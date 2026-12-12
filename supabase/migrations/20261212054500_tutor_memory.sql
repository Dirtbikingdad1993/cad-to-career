-- Explicitly saved tutor preferences, learning notes and optional conversation.
-- Never join this table to student portfolios, project evidence or reporting.
create table public.cad_tutor_memory (
  user_id uuid primary key references auth.users(id) on delete cascade,
  version uuid not null default gen_random_uuid(),
  profile jsonb not null,
  constraint tutor_profile_shape check (
    jsonb_typeof(profile)='object' and octet_length(profile::text)<=524288
    and profile ?& array['name','nickname','notes','keepChat','chat']
    and jsonb_typeof(profile->'name')='string' and length(profile->>'name') between 1 and 32
    and jsonb_typeof(profile->'nickname')='string' and length(profile->>'nickname')<=32
    and jsonb_typeof(profile->'notes')='array' and jsonb_array_length(profile->'notes')<=24
    and jsonb_typeof(profile->'keepChat')='boolean'
    and jsonb_typeof(profile->'chat')='array' and jsonb_array_length(profile->'chat')<=80
    and (profile->'keepChat'='true'::jsonb or jsonb_array_length(profile->'chat')=0)
  )
);
alter table public.cad_tutor_memory enable row level security;
revoke all on public.cad_tutor_memory from public, anon, authenticated;
grant select, insert, update(version, profile), delete on public.cad_tutor_memory to authenticated;
create policy "Learners read their own tutor memory" on public.cad_tutor_memory
  for select to authenticated using ((select auth.uid())=user_id);
create policy "Learners save their own tutor memory" on public.cad_tutor_memory
  for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Learners replace their own tutor memory" on public.cad_tutor_memory
  for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Learners erase their own tutor memory" on public.cad_tutor_memory
  for delete to authenticated using ((select auth.uid())=user_id);
