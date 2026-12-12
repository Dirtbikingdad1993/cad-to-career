-- Run with a privileged test connection. No new account can sign in.
begin;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  practice jsonb := '{"completed":[1,2,3,4],"quizzes":{"1":{"passed":true,"score":100},"2":{"passed":true,"score":100},"3":{"passed":true,"score":100},"4":{"passed":true,"score":100}},"lab":[{"type":"rect","x":0,"y":0,"w":120,"h":70,"id":"p"},{"type":"circle","x":15,"y":15,"d":8,"id":"c"}]}'::jsonb;
  snapshot timestamptz;
begin
  insert into auth.users(id) values (a),(b);
  perform set_config('request.jwt.claim.sub',a::text,true);
  set local role authenticated;
  insert into public.cloud_workspaces(user_id,payload) values(a,'{}') returning updated_at into snapshot;
  update public.cloud_workspaces set payload=practice where user_id=a and updated_at=snapshot;
  if not found then raise exception 'Owner save failed'; end if;
  reset role;
  perform set_config('request.jwt.claim.sub',b::text,true);
  set local role authenticated;
  insert into public.cloud_workspaces(user_id,payload) values(b,'{}');
  if exists(select from public.cloud_workspaces where user_id=a) then raise exception 'Peer can read A'; end if;
  update public.cloud_workspaces set payload='{}' where user_id=a;
  if found then raise exception 'Peer can modify A'; end if;
  if has_table_privilege('authenticated','public.reviewer_memberships','insert') then raise exception 'Learner can grant roles'; end if;
  reset role;
  perform set_config('request.jwt.claim.sub',a::text,true);
  set local role authenticated;
  if not exists(select from public.cloud_workspaces where user_id=a and payload=practice)
     or exists(select from public.cloud_workspaces where user_id=b)
     then raise exception 'Restore mismatch'; end if;
  if exists(select from public.certificates where user_id=a)
     or exists(select from public.quiz_results where user_id=a)
     then raise exception 'Practice granted official credit'; end if;
  reset role;
end $$;
select 'owner save, peer denial, exact restore, practice isolation passed' as checks;
rollback;
