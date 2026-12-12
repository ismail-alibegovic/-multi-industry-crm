--
-- Multi-tenancy
--
-- Every business that signs up gets its own organization. Each user (a row in
-- public.sales) belongs to exactly one organization, and every tenant table
-- carries an organization_id that row level security checks against the
-- organization of the signed-in user.
--
-- The organization_id columns default to public.current_organization_id(), so
-- the frontend never has to send it: inserts made with a user's JWT are
-- stamped with that user's organization automatically.
--

-- 1. Organizations

create table public.organizations (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    business_type text not null default 'general',
    enabled_packs text[] not null default '{}'::text[],
    currency text not null default 'EUR',
    locale text not null default 'en',
    timezone text not null default 'Europe/Sarajevo',
    onboarding_completed boolean not null default false,
    created_at timestamp with time zone not null default now(),
    constraint organizations_business_type_check check (
        business_type in ('general', 'hotel', 'restaurant', 'salon', 'gym')
    ),
    constraint organizations_name_not_blank check (length(trim(name)) > 0)
);

alter table public.organizations enable row level security;

-- 2. Users belong to one organization

alter table public.sales add column organization_id uuid;
alter table public.user_invitations add column organization_id uuid
    references public.organizations(id) on delete cascade;

-- Existing single-tenant data (if any) moves into one default organization.
do $$
declare
  default_org uuid;
begin
  if exists (select 1 from public.sales) then
    insert into public.organizations (name, business_type, onboarding_completed)
    values ('My business', 'general', true)
    returning id into default_org;

    update public.sales set organization_id = default_org;
    update public.user_invitations set organization_id = default_org;
  end if;
end;
$$;

alter table public.sales alter column organization_id set not null;
alter table public.sales
    add constraint sales_organization_id_fkey foreign key (organization_id)
    references public.organizations(id) on delete cascade;
create index sales_organization_id_idx on public.sales using btree (organization_id);

-- 3. The organization of the signed-in user

create or replace function public.current_organization_id() returns uuid
    language plpgsql stable security definer
    set search_path to ''
    as $$
begin
  return (select organization_id from public.sales where user_id = auth.uid());
end;
$$;

revoke all on function public.current_organization_id() from public, anon;
grant execute on function public.current_organization_id() to authenticated, service_role;

-- 4. organization_id on every tenant table

do $$
declare
  t text;
  default_org uuid;
begin
  select id into default_org from public.organizations order by created_at limit 1;

  foreach t in array array['companies', 'contacts', 'contact_notes', 'deals', 'deal_notes', 'tags', 'tasks'] loop
    execute format('alter table public.%I add column organization_id uuid', t);
    if default_org is not null then
      execute format('update public.%I set organization_id = %L', t, default_org);
    end if;
    execute format('alter table public.%I alter column organization_id set not null', t);
    execute format('alter table public.%I alter column organization_id set default public.current_organization_id()', t);
    execute format(
      'alter table public.%I add constraint %I foreign key (organization_id) references public.organizations(id) on delete cascade',
      t, t || '_organization_id_fkey'
    );
    execute format('create index %I on public.%I using btree (organization_id)', t || '_organization_id_idx', t);
  end loop;
end;
$$;

-- 5. Configuration becomes one row per organization.
-- The frontend keeps reading and writing "configuration?id=eq.1": RLS narrows
-- that to the row of the user's own organization.

alter table public.configuration drop constraint configuration_singleton;
alter table public.configuration drop constraint configuration_pkey;
alter table public.configuration add column organization_id uuid;

update public.configuration
set organization_id = (select id from public.organizations order by created_at limit 1);
delete from public.configuration where organization_id is null;

alter table public.configuration alter column organization_id set not null;
alter table public.configuration alter column organization_id set default public.current_organization_id();
alter table public.configuration add constraint configuration_pkey primary key (organization_id);
alter table public.configuration
    add constraint configuration_organization_id_fkey foreign key (organization_id)
    references public.organizations(id) on delete cascade;

-- 6. Row level security scoped to the organization

do $$
declare
  t text;
  p record;
begin
  foreach t in array array['companies', 'contacts', 'contact_notes', 'deals', 'deal_notes', 'tags', 'tasks', 'sales', 'configuration'] loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
  end loop;

  foreach t in array array['companies', 'contacts', 'contact_notes', 'deals', 'deal_notes', 'tags', 'tasks'] loop
    execute format(
      'create policy "Organization members can read" on public.%I for select to authenticated using (organization_id = public.current_organization_id())', t);
    execute format(
      'create policy "Organization members can insert" on public.%I for insert to authenticated with check (organization_id = public.current_organization_id())', t);
    execute format(
      'create policy "Organization members can update" on public.%I for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id())', t);
    execute format(
      'create policy "Organization members can delete" on public.%I for delete to authenticated using (organization_id = public.current_organization_id())', t);
  end loop;
end;
$$;

create policy "Organization members can read" on public.sales
    for select to authenticated
    using (organization_id = public.current_organization_id());

create policy "Organization members can read" on public.configuration
    for select to authenticated
    using (organization_id = public.current_organization_id());
create policy "Organization admins can insert" on public.configuration
    for insert to authenticated
    with check (organization_id = public.current_organization_id() and public.is_admin());
create policy "Organization admins can update" on public.configuration
    for update to authenticated
    using (organization_id = public.current_organization_id() and public.is_admin())
    with check (organization_id = public.current_organization_id() and public.is_admin());

create policy "Organization members can read" on public.organizations
    for select to authenticated
    using (id = public.current_organization_id());
create policy "Organization admins can update" on public.organizations
    for update to authenticated
    using (id = public.current_organization_id() and public.is_admin())
    with check (id = public.current_organization_id() and public.is_admin());

grant select on table public.organizations to authenticated;
-- Admins may change these columns only (never the id or created_at)
grant update (name, business_type, enabled_packs, currency, locale, timezone, onboarding_completed)
    on table public.organizations to authenticated;
grant all on table public.organizations to service_role;

-- 7. Sign-up: a new user creates a new organization, an invited user joins
-- the organization that invited them.

create or replace function public.handle_new_user() returns trigger
    language plpgsql security definer
    set search_path to ''
    as $$
declare
  invitation_found boolean;
  invited_org uuid;
  new_org uuid;
  org_name text;
  org_type text;
begin
  delete from public.user_invitations
  where user_id = new.id
  returning organization_id into invited_org;
  invitation_found := found;

  if invitation_found and invited_org is not null then
    insert into public.sales (first_name, last_name, email, user_id, administrator, organization_id)
    values (
      coalesce(new.raw_user_meta_data ->> 'first_name', new.raw_user_meta_data -> 'custom_claims' ->> 'first_name', 'Pending'),
      coalesce(new.raw_user_meta_data ->> 'last_name', new.raw_user_meta_data -> 'custom_claims' ->> 'last_name', 'Pending'),
      new.email,
      new.id,
      false,
      invited_org
    );
    return new;
  end if;

  org_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'organization_name', '')), '');
  org_type := coalesce(new.raw_user_meta_data ->> 'business_type', 'general');
  if org_type not in ('general', 'hotel', 'restaurant', 'salon', 'gym') then
    org_type := 'general';
  end if;

  insert into public.organizations (name, business_type)
  values (coalesce(org_name, 'My business'), org_type)
  returning id into new_org;

  insert into public.configuration (organization_id, config)
  values (new_org, '{}'::jsonb);

  insert into public.sales (first_name, last_name, email, user_id, administrator, organization_id)
  values (
    coalesce(new.raw_user_meta_data ->> 'first_name', new.raw_user_meta_data -> 'custom_claims' ->> 'first_name', 'Pending'),
    coalesce(new.raw_user_meta_data ->> 'last_name', new.raw_user_meta_data -> 'custom_claims' ->> 'last_name', 'Pending'),
    new.email,
    new.id,
    true,
    new_org
  );
  return new;
end;
$$;

-- 8. Attachments: files live under a folder named after the organization.
-- Note: the bucket is public (anyone with a file's URL can open it), as in
-- upstream Atomic CRM. These policies stop users from listing, uploading or
-- deleting another organization's files.

drop policy if exists "Attachments 1mt4rzk_0" on storage.objects;
drop policy if exists "Attachments 1mt4rzk_1" on storage.objects;
drop policy if exists "Attachments 1mt4rzk_3" on storage.objects;

create policy "Organization attachments read" on storage.objects
    for select to authenticated
    using (bucket_id = 'attachments' and (storage.foldername(name))[1] = public.current_organization_id()::text);
create policy "Organization attachments insert" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = public.current_organization_id()::text);
create policy "Organization attachments delete" on storage.objects
    for delete to authenticated
    using (bucket_id = 'attachments' and (storage.foldername(name))[1] = public.current_organization_id()::text);
