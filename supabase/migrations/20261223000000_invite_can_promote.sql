-- An Owner invite now also works for someone who is already a member: they become an owner.
-- A Member invite never lowers an owner to member.
create or replace function public.accept_invite(p_token text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_invite public.club_invites;
  v_email text;
begin
  select * into v_invite from public.club_invites where token = p_token;
  if v_invite.id is null then
    raise exception 'Invite not found';
  end if;
  if v_invite.accepted_at is not null then
    raise exception 'This invite was already used';
  end if;
  select email into v_email from auth.users where id = auth.uid();
  if v_email is null or lower(v_email) <> lower(v_invite.email) then
    raise exception 'This invite was sent to a different email address';
  end if;

  insert into public.club_members (club_id, user_id, role)
  values (v_invite.club_id, auth.uid(), v_invite.role)
  on conflict (club_id, user_id) do update
    set role = 'owner'
    where excluded.role = 'owner';

  update public.club_invites set accepted_at = now() where id = v_invite.id;
  return v_invite.club_id;
end;
$$;
