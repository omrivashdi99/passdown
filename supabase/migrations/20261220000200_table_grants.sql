-- New Supabase projects do not expose tables to the API by default.
-- Grant only what the app needs. RLS policies still decide which ROWS each user sees.
-- Logged-out visitors (anon) get nothing.

grant usage on schema public to authenticated, service_role;

-- Edge Functions use the service role (server only, never in the browser).
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;

grant select on public.clubs to authenticated;
grant insert (name, school) on public.clubs to authenticated;
-- update (name, school) on clubs was granted in the init migration.

grant select, delete on public.club_members to authenticated;

grant select, delete on public.club_invites to authenticated;
grant insert (club_id, email, role) on public.club_invites to authenticated;

grant select, delete on public.documents to authenticated;
grant insert (id, club_id, storage_path, filename, mime_type) on public.documents to authenticated;

grant select on public.document_chunks to authenticated;
grant select on public.gap_questions to authenticated;
-- update (answer, status) on gap_questions was granted in the init migration.
grant select on public.guides to authenticated;
grant select on public.usage to authenticated;
