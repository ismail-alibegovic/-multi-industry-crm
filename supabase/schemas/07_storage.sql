--
-- Storage
-- This file declares storage bucket policies.
-- Attachments live under a folder named after the organization id.
--

create policy "Organization attachments read" on storage.objects for select to authenticated using (bucket_id = 'attachments' and (storage.foldername(name))[1] = public.current_organization_id()::text);
create policy "Organization attachments insert" on storage.objects for insert to authenticated with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = public.current_organization_id()::text);
create policy "Organization attachments delete" on storage.objects for delete to authenticated using (bucket_id = 'attachments' and (storage.foldername(name))[1] = public.current_organization_id()::text);
