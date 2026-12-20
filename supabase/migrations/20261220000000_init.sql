-- PassDown v1 schema: tables, Row Level Security, storage bucket, pgvector search.

create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text,
  created_at timestamptz not null default now()
);

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  school text,
  created_by uuid not null default auth.uid() references auth.users (id),
  plan text not null default 'free' check (plan in ('free', 'club')),
  stripe_customer_id text,
  stripe_subscription_id text,
  plan_renews_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.club_members (
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

create table public.club_invites (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  email text not null,
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  role text not null default 'member' check (role in ('owner', 'member')),
  invited_by uuid default auth.uid() references auth.users (id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  storage_path text not null,
  filename text not null,
  mime_type text,
  status text not null default 'processing' check (status in ('processing', 'ready', 'failed')),
  error text,
  uploaded_by uuid default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.document_chunks (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.documents (id) on delete cascade,
  club_id uuid not null references public.clubs (id) on delete cascade,
  content text not null,
  embedding extensions.vector(1536) not null
);
create index document_chunks_club_idx on public.document_chunks (club_id);
create index document_chunks_embedding_idx on public.document_chunks
  using hnsw (embedding extensions.vector_cosine_ops);

create table public.gap_questions (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  topic text not null,
  question text not null,
  answer text,
  status text not null default 'open' check (status in ('open', 'answered', 'skipped')),
  created_at timestamptz not null default now()
);

create table public.guides (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  content_md text not null,
  created_at timestamptz not null default now()
);

create table public.usage (
  club_id uuid not null references public.clubs (id) on delete cascade,
  year_month text not null, -- e.g. '2026-12'
  files_uploaded int not null default 0,
  questions_asked int not null default 0,
  primary key (club_id, year_month)
);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so RLS policies can call them safely)
-- ---------------------------------------------------------------------------

create or replace function public.is_club_member(p_club_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club_members
    where club_id = p_club_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_club_owner(p_club_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.club_members
    where club_id = p_club_id and user_id = auth.uid() and role = 'owner'
  );
$$;

-- Storage paths look like '{club_id}/{file}'. Returns false for malformed paths.
create or replace function public.can_access_club_path(p_path text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_club uuid;
begin
  begin
    v_club := split_part(p_path, '/', 1)::uuid;
  exception when others then
    return false;
  end;
  return public.is_club_member(v_club);
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Create a profile row for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- The creator of a club becomes its owner.
create or replace function public.handle_new_club()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.club_members (club_id, user_id, role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;

create trigger on_club_created
  after insert on public.clubs
  for each row execute function public.handle_new_club();

-- Free clubs may hold at most 3 files.
create or replace function public.enforce_file_limit()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_plan text;
  v_count int;
begin
  select plan into v_plan from public.clubs where id = new.club_id;
  if v_plan = 'free' then
    select count(*) into v_count from public.documents where club_id = new.club_id;
    if v_count >= 3 then
      raise exception 'FREE_LIMIT_FILES: Free clubs can upload up to 3 files. Upgrade to PassDown Club for unlimited files.';
    end if;
  end if;
  return new;
end;
$$;

create trigger documents_file_limit
  before insert on public.documents
  for each row execute function public.enforce_file_limit();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Accept an invite: the signed-in user's email must match the invite email.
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
  on conflict (club_id, user_id) do nothing;

  update public.club_invites set accepted_at = now() where id = v_invite.id;
  return v_invite.club_id;
end;
$$;

-- Vector search, limited to one club. Runs with the caller's rights, so RLS applies too.
create or replace function public.match_chunks(
  p_club_id uuid,
  p_embedding extensions.vector(1536),
  p_count int default 8
)
returns table (id bigint, document_id uuid, filename text, content text, similarity float)
language sql stable set search_path = ''
as $$
  select c.id, c.document_id, d.filename, c.content,
         1 - (c.embedding operator(extensions.<=>) p_embedding) as similarity
  from public.document_chunks c
  join public.documents d on d.id = c.document_id
  where c.club_id = p_club_id
  order by c.embedding operator(extensions.<=>) p_embedding
  limit p_count;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.club_invites enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.gap_questions enable row level security;
alter table public.guides enable row level security;
alter table public.usage enable row level security;

-- profiles: see yourself and people in your clubs; edit only yourself.
create policy "profiles_select" on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1 from public.club_members m
      where m.user_id = profiles.id and public.is_club_member(m.club_id)
    )
  );
create policy "profiles_update_self" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- clubs: members read; anyone signed in can create; owners rename.
-- Billing columns are changed only by the Stripe webhook (service role).
create policy "clubs_select" on public.clubs for select to authenticated
  using (created_by = auth.uid() or public.is_club_member(id));
create policy "clubs_insert" on public.clubs for insert to authenticated
  with check (created_by = auth.uid() and plan = 'free');
create policy "clubs_update_owner" on public.clubs for update to authenticated
  using (public.is_club_owner(id));
revoke update on public.clubs from authenticated;
grant update (name, school) on public.clubs to authenticated;

-- club_members: members see the roster; owners remove people.
create policy "members_select" on public.club_members for select to authenticated
  using (public.is_club_member(club_id));
create policy "members_delete_owner" on public.club_members for delete to authenticated
  using (public.is_club_owner(club_id) and user_id <> auth.uid());

-- club_invites: owners create, see and cancel invites.
create policy "invites_select_owner" on public.club_invites for select to authenticated
  using (public.is_club_owner(club_id));
create policy "invites_insert_owner" on public.club_invites for insert to authenticated
  with check (public.is_club_owner(club_id));
create policy "invites_delete_owner" on public.club_invites for delete to authenticated
  using (public.is_club_owner(club_id));

-- documents: members read and upload; owners delete. Status is set by functions.
create policy "documents_select" on public.documents for select to authenticated
  using (public.is_club_member(club_id));
create policy "documents_insert" on public.documents for insert to authenticated
  with check (public.is_club_member(club_id) and status = 'processing');
create policy "documents_delete_owner" on public.documents for delete to authenticated
  using (public.is_club_owner(club_id));

-- document_chunks: members read (for search); written only by functions.
create policy "chunks_select" on public.document_chunks for select to authenticated
  using (public.is_club_member(club_id));

-- gap_questions: members read and answer; written by find-gaps function.
create policy "gaps_select" on public.gap_questions for select to authenticated
  using (public.is_club_member(club_id));
create policy "gaps_update" on public.gap_questions for update to authenticated
  using (public.is_club_member(club_id)) with check (public.is_club_member(club_id));
revoke update on public.gap_questions from authenticated;
grant update (answer, status) on public.gap_questions to authenticated;

-- guides and usage: members read; written by functions.
create policy "guides_select" on public.guides for select to authenticated
  using (public.is_club_member(club_id));
create policy "usage_select" on public.usage for select to authenticated
  using (public.is_club_member(club_id));

-- ---------------------------------------------------------------------------
-- Storage: private bucket 'club-files', paths '{club_id}/{document_id}-{filename}'
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('club-files', 'club-files', false, 20971520) -- 20 MB
on conflict (id) do nothing;

create policy "club_files_select" on storage.objects for select to authenticated
  using (bucket_id = 'club-files' and public.can_access_club_path(name));
create policy "club_files_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'club-files' and public.can_access_club_path(name));
create policy "club_files_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'club-files' and public.can_access_club_path(name));
