-- Uploads must be stored inside their own club's folder ('{club_id}/...').
-- Without this, a member could point a document at another club's file path.
drop policy "documents_insert" on public.documents;
create policy "documents_insert" on public.documents for insert to authenticated
  with check (
    public.is_club_member(club_id)
    and status = 'processing'
    and split_part(storage_path, '/', 1) = club_id::text
  );

-- Lets the invite page open the club when the signed-in user already belongs to it
-- (for example, the invite link was opened twice). Returns null otherwise.
create or replace function public.invite_club_if_member(p_token text)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select i.club_id from public.club_invites i
  where i.token = p_token and public.is_club_member(i.club_id);
$$;
revoke execute on function public.invite_club_if_member(text) from public, anon;
grant execute on function public.invite_club_if_member(text) to authenticated;
