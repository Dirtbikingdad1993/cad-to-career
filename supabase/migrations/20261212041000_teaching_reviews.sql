-- Consent starts off, including for existing public profiles.
alter table public.portfolio_profiles add column shared_certificate_id uuid
  references public.certificates(id) on delete set null;
create index portfolio_cert_fk on public.portfolio_profiles(shared_certificate_id);

-- The authenticated assessment service supplies the reviewer identity.
-- Use the original locked transaction for eligibility, then store its breakdown atomically.
create function public.cad_score_review(p_submission_id uuid, p_reviewer_id uuid, p_verdict text,
  p_feedback text, p_points integer[]) returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
 if array_ndims(p_points) is distinct from 1 or array_lower(p_points,1)<>1 or cardinality(p_points)<>4
    or array_position(p_points,null) is not null or p_points[1] not between 0 and 40
    or p_points[2] not between 0 and 25 or p_points[3] not between 0 and 20 or p_points[4] not between 0 and 15
    or length(trim(coalesce(p_feedback,''))) not between 12 and 2500
 then raise exception 'Invalid evidence score or feedback' using errcode='22023';end if;
 result=public.cad_finish_review(p_submission_id,p_reviewer_id,p_verdict,
    p_points[1]+p_points[2]+p_points[3]+p_points[4],p_feedback);
 update public.project_reviews set rubric=jsonb_build_object('version','criteria-v2','points',p_points)
 where submission_id=p_submission_id and reviewer_id=p_reviewer_id and reviewed_at=now();
 if not found then raise exception 'Could not record criteria';end if;
 return result;
end $$;
revoke all on function public.cad_score_review(uuid,uuid,text,text,integer[]) from public,anon,authenticated;
grant execute on function public.cad_score_review(uuid,uuid,text,text,integer[]) to service_role;

create function public.cad_review_workload() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('waiting',count(*),'ready',count(*) filter(where e.cleared),
 'blocked',count(*) filter(where not e.cleared),'oldest',min(s.submitted_at),
 'overdue',count(*) filter(where s.submitted_at<now()-interval '7 days'),
 'recent',(select count(*) from public.project_reviews where reviewed_at>=now()-interval '7 days'))
 from public.project_submissions s left join public.evidence_scans e on e.submission_id=s.id
 where s.project_id>1 and s.status='needs_review'
$$;
revoke all on function public.cad_review_workload() from public,anon,authenticated;
grant execute on function public.cad_review_workload() to service_role;
