begin;
do $$
declare
  one uuid:=gen_random_uuid(); two uuid:=gen_random_uuid();
  ca uuid:=gen_random_uuid(); cb uuid:=gen_random_uuid();
  teacher uuid:=gen_random_uuid(); other_teacher uuid:=gen_random_uuid();
  reviewer uuid:=gen_random_uuid(); sub uuid:=gen_random_uuid();
  learners uuid[]:=array(select gen_random_uuid() from generate_series(1,6));
  learner uuid; report jsonb;
begin
  insert into auth.users(id,email_confirmed_at) select unnest(learners||array[teacher,other_teacher,reviewer]),now();
  insert into public.reviewer_memberships(user_id,role) values(reviewer,'reviewer');
  insert into training_private.organizations(id,name) values(one,'Workshop A'),(two,'Workshop B');
  insert into training_private.cohorts(id,organization_id,label,starts_at,ends_at,agreement_ref,enabled)
    values(ca,one,'Day',now()-interval '1 day',now()+interval '30 days','fixture',true),
          (cb,two,'Evening',now()-interval '2 days',now()+interval '32 days','fixture',true);
  insert into training_private.seats(cohort_id,user_id,seat_role) values
    (ca,teacher,'instructor'),(cb,other_teacher,'instructor'),(cb,learners[1],'learner');
  insert into training_private.seats(cohort_id,user_id,seat_role) select ca,unnest(learners),'learner';
  if has_function_privilege('anon','public.cad_training_summary()','execute')
    or has_table_privilege('authenticated','training_private.seats','select')
    or has_table_privilege('authenticated','training_private.seats','insert')
    or has_table_privilege('authenticated','training_private.seats','update') then raise exception 'direct grant';end if;
  perform set_config('request.jwt.claim.sub',reviewer::text,true);
  set local role authenticated;
  if public.cad_training_summary()<>'[]' then raise exception 'global reviewer saw a cohort'; end if;
  reset role;
  foreach learner in array learners[1:5] loop
    perform set_config('request.jwt.claim.sub',learner::text,true);
    set local role authenticated;
    if public.cad_training_summary()->0->>'sharing'<>'false' then raise exception 'consent default';end if;
    perform public.cad_training_consent(ca,true);
    reset role;
  end loop;
  perform set_config('request.jwt.claim.sub',learners[1]::text,true);
  set local role authenticated;
  report:=public.cad_training_summary();
  if jsonb_array_length(report)<>2 or report->1->>'sharing'<>'false' or report->0->>'totals' is not null
    then raise exception 'two memberships or learner visibility'; end if;
  reset role;
  insert into public.quiz_results(user_id,lesson_id,assessment_version,passed,score,taken_at)
    values(learners[1],1,'foundations-v2-private',true,100,now()),
          (learners[1],2,'foundations-v2-private',true,100,now()-interval '1 hour'),
          (learners[6],1,'foundations-v2-private',true,100,now()),
          (learners[2],1,'practice',true,100,now());
  insert into public.project_submissions(user_id,project_id,status,score)
    values(learners[1],1,'approved',100),(learners[1],1,'approved',100),(learners[6],1,'approved',100);
  insert into public.project_submissions(id,user_id,project_id) values(sub,learners[2],2);
  insert into public.evidence_scans(submission_id,cleared) values(sub,true);
  update public.project_submissions set status='approved',score=90,reviewer_id=reviewer,reviewed_at=now() where id=sub;
  insert into public.project_reviews(submission_id,reviewer_id,score,verdict,feedback)
    values(sub,reviewer,90,'approved','A personal feedback sentence');
  perform set_config('request.jwt.claim.sub',teacher::text,true);
  set local role authenticated;
  report:=public.cad_training_summary();
  if jsonb_array_length(report)<>1 or report->0->>'id'<>ca::text
    or report->0->'totals' is distinct from '{"learners":5,"quizPasses":1,"geometry":1,"reviewed":1}'::jsonb
    or report::text like '%'||learners[1]::text||'%' or report::text like '%feedback%'
    then raise exception 'summary scope and metrics'; end if;
  begin perform public.cad_training_consent(cb,true);raise exception 'cross-tenant action';
    exception when insufficient_privilege then null;end;
  begin perform public.cad_training_consent(ca,true);raise exception 'staff claimed consent';
    exception when insufficient_privilege then null;end;
  reset role;
  perform set_config('request.jwt.claim.sub',learners[1]::text,true);
  set local role authenticated;
  perform public.cad_training_consent(ca,false);
  reset role;
  perform set_config('request.jwt.claim.sub',teacher::text,true);
  set local role authenticated;
  if public.cad_training_summary()->0->>'totals' is not null then raise exception 'withdrawal did not suppress totals';end if;
  reset role;
  delete from auth.users where id=learners[5];
  if exists(select from training_private.seats where user_id=learners[5]) then raise exception 'deletion';end if;
  update training_private.cohorts set starts_at=now()-interval '35 days',ends_at=now()-interval '1 day' where id=ca;
  set local role authenticated;
  if public.cad_training_summary()<>'[]' then raise exception 'expired report';end if;
  reset role;
  delete from training_private.organizations where id=one;
  if exists(select from training_private.seats where cohort_id=ca)
     or not exists(select from auth.users where id=learners[1])
     or not exists(select from training_private.seats where cohort_id=cb and user_id=learners[1])
     then raise exception 'cohort purge';end if;
end $$;
select 'training isolation, aggregate counts, consent, minimum size, expiry and deletion passed' as checks;
rollback;
