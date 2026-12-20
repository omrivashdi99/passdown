-- Lock down helper functions: nobody logged out may call them, and trigger
-- functions are not callable through the API at all.

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_new_club() from public, anon, authenticated;
revoke execute on function public.enforce_file_limit() from public, anon, authenticated;

-- Needed by signed-in users (RLS policies and the invite page), not by visitors.
revoke execute on function public.is_club_member(uuid) from public, anon;
revoke execute on function public.is_club_owner(uuid) from public, anon;
revoke execute on function public.can_access_club_path(text) from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
revoke execute on function public.match_chunks(uuid, extensions.vector, int) from public, anon;

grant execute on function public.is_club_member(uuid) to authenticated, service_role;
grant execute on function public.is_club_owner(uuid) to authenticated, service_role;
grant execute on function public.can_access_club_path(text) to authenticated, service_role;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.match_chunks(uuid, extensions.vector, int) to authenticated, service_role;
