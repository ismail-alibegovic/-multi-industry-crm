--
-- Row Level Security
-- This file declares RLS policies for all tables.
--

-- Enable RLS on all tables
alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.contact_notes enable row level security;
alter table public.deals enable row level security;
alter table public.deal_notes enable row level security;
alter table public.sales enable row level security;
alter table public.tags enable row level security;
alter table public.tasks enable row level security;
alter table public.configuration enable row level security;
alter table public.favicons_excluded_domains enable row level security;
alter table public.user_invitations enable row level security;
alter table public.organizations enable row level security;

-- Tenant tables: members of an organization see and change only its rows.

-- companies
create policy "Organization members can read" on public.companies for select to authenticated using (organization_id = public.current_organization_id());
create policy "Organization members can insert" on public.companies for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "Organization members can update" on public.companies for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "Organization members can delete" on public.companies for delete to authenticated using (organization_id = public.current_organization_id());

-- contacts
create policy "Organization members can read" on public.contacts for select to authenticated using (organization_id = public.current_organization_id());
create policy "Organization members can insert" on public.contacts for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "Organization members can update" on public.contacts for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "Organization members can delete" on public.contacts for delete to authenticated using (organization_id = public.current_organization_id());

-- contact_notes
create policy "Organization members can read" on public.contact_notes for select to authenticated using (organization_id = public.current_organization_id());
create policy "Organization members can insert" on public.contact_notes for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "Organization members can update" on public.contact_notes for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "Organization members can delete" on public.contact_notes for delete to authenticated using (organization_id = public.current_organization_id());

-- deals
create policy "Organization members can read" on public.deals for select to authenticated using (organization_id = public.current_organization_id());
create policy "Organization members can insert" on public.deals for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "Organization members can update" on public.deals for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "Organization members can delete" on public.deals for delete to authenticated using (organization_id = public.current_organization_id());

-- deal_notes
create policy "Organization members can read" on public.deal_notes for select to authenticated using (organization_id = public.current_organization_id());
create policy "Organization members can insert" on public.deal_notes for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "Organization members can update" on public.deal_notes for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "Organization members can delete" on public.deal_notes for delete to authenticated using (organization_id = public.current_organization_id());

-- tags
create policy "Organization members can read" on public.tags for select to authenticated using (organization_id = public.current_organization_id());
create policy "Organization members can insert" on public.tags for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "Organization members can update" on public.tags for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "Organization members can delete" on public.tags for delete to authenticated using (organization_id = public.current_organization_id());

-- tasks
create policy "Organization members can read" on public.tasks for select to authenticated using (organization_id = public.current_organization_id());
create policy "Organization members can insert" on public.tasks for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "Organization members can update" on public.tasks for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "Organization members can delete" on public.tasks for delete to authenticated using (organization_id = public.current_organization_id());

-- Sales: members see the users of their own organization
create policy "Organization members can read" on public.sales for select to authenticated using (organization_id = public.current_organization_id());

-- Configuration (one row per organization, admin-only for writes)
create policy "Organization members can read" on public.configuration for select to authenticated using (organization_id = public.current_organization_id());
create policy "Organization admins can insert" on public.configuration for insert to authenticated with check (organization_id = public.current_organization_id() and public.is_admin());
create policy "Organization admins can update" on public.configuration for update to authenticated using (organization_id = public.current_organization_id() and public.is_admin()) with check (organization_id = public.current_organization_id() and public.is_admin());

-- Organizations
create policy "Organization members can read" on public.organizations for select to authenticated using (id = public.current_organization_id());
create policy "Organization admins can update" on public.organizations for update to authenticated using (id = public.current_organization_id() and public.is_admin()) with check (id = public.current_organization_id() and public.is_admin());

-- Favicons excluded domains
create policy "Enable access for authenticated users only" on public.favicons_excluded_domains to authenticated using (true) with check (true);
