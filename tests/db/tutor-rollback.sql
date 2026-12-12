begin;
do $$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); v uuid;
  value jsonb:='{"name":"Lua","nickname":"","notes":["Use metric"],"chat":[],"keepChat":false}'::jsonb;
begin
  insert into auth.users(id) values(a),(b);
  if has_table_privilege('anon','public.cad_tutor_memory','select') then raise exception 'Anonymous read'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  set local role authenticated;
  insert into public.cad_tutor_memory(user_id,profile) values(a,value) returning version into v;
  begin
    update public.cad_tutor_memory set profile=value||'{"chat":["forgotten"]}'::jsonb where user_id=a;
    raise exception 'Opt-out should prohibit transcripts';
  exception when check_violation then null;end;
  update public.cad_tutor_memory set profile=value,version=gen_random_uuid() where user_id=a and version=v;
  if not found then raise exception 'Owner could not update';end if;
  update public.cad_tutor_memory set profile=value where user_id=a and version=v;
  if found then raise exception 'Stale edit';end if;
  reset role;
  perform set_config('request.jwt.claim.sub',b::text,true);
  set local role authenticated;
  if exists(select from public.cad_tutor_memory where user_id=a) then raise exception 'Peer read';end if;
  update public.cad_tutor_memory set profile=value where user_id=a;
  if found then raise exception 'Peer update';end if;
  delete from public.cad_tutor_memory where user_id=a;
  if found then raise exception 'Peer deletion';end if;
  begin
    insert into public.cad_tutor_memory(user_id,profile) values(a,value);
    raise exception 'Peer insert';
  exception when insufficient_privilege then null;end;
  insert into public.cad_tutor_memory(user_id,profile) values(b,value);
  delete from public.cad_tutor_memory where user_id=b;
  if not found then raise exception 'Owner deletion';end if;
  reset role;
  delete from auth.users where id=a;
  if exists(select from public.cad_tutor_memory where user_id=a) then raise exception 'Account deletion';end if;
end $$;
select 'tutor memory isolation, consent, stale writes and deletion passed' as checks;
rollback;
