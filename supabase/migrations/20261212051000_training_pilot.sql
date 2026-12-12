-- Pilot data is separate from the public, fictional /pilot/ page.
-- Operator provisioning only. Nothing in this migration enrolls a person.
create schema training_private;
revoke all on schema training_private from public, anon, authenticated;
grant usage on schema training_private to authenticated;

create table training_private.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100)
);
create table training_private.cohorts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references training_private.organizations on delete cascade,
  label text not null check (length(trim(label)) between 1 and 80),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  agreement_ref text check (length(trim(agreement_ref)) between 1 and 100),
  enabled boolean not null default false,
  check (ends_at - starts_at between interval '28 days' and interval '42 days'),
  check (not enabled or agreement_ref is not null),
  unique (organization_id, label)
);
create table training_private.seats (
  cohort_id uuid not null references training_private.cohorts on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  seat_role text not null check (seat_role in ('learner','instructor')),
  consented_at timestamptz,
  check (seat_role = 'learner' or consented_at is null),
  primary key(cohort_id,user_id)
);
create index training_user_seats on training_private.seats(user_id);
alter table training_private.organizations enable row level security;
alter table training_private.cohorts enable row level security;
alter table training_private.seats enable row level security;
revoke all on all tables in schema training_private from public, anon, authenticated;

create function training_private.opt_in(p_cohort uuid, p_share boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_share is null then raise invalid_parameter_value; end if;
  update training_private.seats s
  set consented_at = case when p_share then coalesce(s.consented_at, now()) end
  from training_private.cohorts c, auth.users u
  where s.user_id = auth.uid() and s.user_id=u.id and u.email_confirmed_at is not null
    and s.seat_role='learner' and s.cohort_id=p_cohort and c.id=s.cohort_id
    and (not p_share or (c.enabled and now()>=c.starts_at and now()<c.ends_at));
  if not found then raise insufficient_privilege; end if;
  return p_share;
end $$;

create function training_private.report()
returns jsonb language sql stable security definer set search_path = '' as $$
  with mine as materialized (
    select c.id, o.name, c.label, c.starts_at, c.ends_at, s.seat_role, s.consented_at
    from training_private.seats s
    join training_private.cohorts c on c.id=s.cohort_id
    join training_private.organizations o on o.id=c.organization_id
    join auth.users u on u.id=s.user_id
    where s.user_id=auth.uid() and u.email_confirmed_at is not null
      and c.enabled and now()>=c.starts_at and now()<c.ends_at
  ), sharing as materialized (
    select m.id, s.user_id, greatest(m.starts_at,s.consented_at) since
    from mine m join training_private.seats s on s.cohort_id=m.id
    join auth.users u on u.id=s.user_id
    where m.seat_role='instructor' and s.seat_role='learner' and u.email_confirmed_at is not null
      and s.consented_at is not null and s.consented_at<=now()
  ), visible as (
    select id,count(*) learners from sharing group by id having count(*)>=5
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',m.id,'organization',m.name,'label',m.label,'role',m.seat_role,
    'starts',m.starts_at,'ends',m.ends_at,'sharing',m.consented_at is not null,
    'totals',case when v.learners is not null then jsonb_build_object(
      'learners',v.learners,
      'quizPasses',(select count(distinct (q.user_id,q.lesson_id))
        from sharing a join public.quiz_results q on a.user_id=q.user_id
        where a.id=m.id and q.passed and q.assessment_version='foundations-v2-private'
          and q.lesson_id between 1 and 20 and q.taken_at between a.since and now()),
      'geometry',(select count(distinct p.user_id)
        from sharing a join public.project_submissions p on a.user_id=p.user_id
        where a.id=m.id and p.project_id=1 and p.status='approved' and p.score=100
          and p.submitted_at between a.since and now()),
      'reviewed',(select count(distinct (p.user_id,p.project_id))
        from sharing a join public.project_submissions p on a.user_id=p.user_id
        join public.project_reviews r on r.submission_id=p.id and r.reviewer_id=p.reviewer_id
        where a.id=m.id and p.project_id between 2 and 5 and p.status='approved'
          and r.verdict='approved' and r.reviewer_id<>p.user_id and r.score=p.score
          and p.submitted_at>=a.since and r.reviewed_at between p.submitted_at and now())
    ) end
  ) order by m.name,m.label,m.id),'[]'::jsonb)
  from mine m left join visible v on v.id=m.id
$$;

-- Names are schema-qualified. Only the invoker entry points are exposed by PostgREST.
create function public.cad_training_summary() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select training_private.report()
$$;
create function public.cad_training_consent(p_cohort uuid,p_share boolean) returns boolean
language sql security invoker set search_path = '' as $$
  select training_private.opt_in(p_cohort,p_share)
$$;
revoke all on function training_private.report(), training_private.opt_in(uuid,boolean),
  public.cad_training_summary(), public.cad_training_consent(uuid,boolean) from public, anon, authenticated;
grant execute on function training_private.report(), training_private.opt_in(uuid,boolean),
  public.cad_training_summary(), public.cad_training_consent(uuid,boolean) to authenticated;
