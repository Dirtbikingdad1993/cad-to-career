begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); sub uuid:=gen_random_uuid(); cert uuid:=gen_random_uuid(); n int;
begin
insert into auth.users(id) values(a),(b);
insert into public.cloud_workspaces(user_id,payload) values(a,'{"completed":[1]}'),(b,'{"completed":[2]}');
insert into public.reviewer_memberships(user_id,role) values(b,'reviewer'),(a,'reviewer');
insert into public.project_submissions(id,user_id,project_id) values(sub,a,5);
perform set_config('request.jwt.claim.sub',a::text,true);
set local role authenticated;
select count(*) into n from public.cloud_workspaces where user_id in (a,b);
if n<>1 or not exists(select from public.cloud_workspaces where user_id=a) then raise exception 'visibility';end if;
update public.cloud_workspaces set payload='{}' where user_id=b;
if found then raise exception 'isolation';end if;
if has_table_privilege('authenticated','public.reviewer_memberships','insert') or has_table_privilege('authenticated','public.quiz_results','update') then raise exception 'privileges';end if;
reset role;
begin perform public.cad_finish_review(sub,a,'approved',90,'Test review with sample feedback for this project');raise exception 'self';exception when insufficient_privilege then null;end;
begin perform public.cad_finish_review(sub,b,'approved',90,'Temporary clearance check for testing only.');raise exception 'uncleared approval';exception when check_violation then null;end;
insert into public.evidence_scans(submission_id,cleared) values(sub,true);
perform public.cad_finish_review(sub,b,'approved',90,'Satisfactory capstone for temporary review test only.');
if not exists(select from public.project_submissions where id=sub and status='approved') then raise exception 'review';end if;
insert into public.certificates(id,user_id,public_name,program_code) values(cert,a,'Rollback test','cad-foundations');
update public.certificates set revoked_at=now() where id=cert;
if not exists(select from public.certificates where id=cert and revoked_at is not null) then raise exception 'revocation';end if;
end $$;
select 'isolation,review,revocation passed' as checks;
rollback;
