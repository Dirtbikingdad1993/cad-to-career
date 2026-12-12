-- Private scanner state. No changes to existing file contents or student rows.
create table public.evidence_scans (
 submission_id uuid primary key references public.project_submissions(id) on delete cascade,
 cleared boolean not null,
 checked_at timestamptz not null default now()
);
create table public.scanner_health (
 singleton boolean primary key default true check(singleton),
 seen_at timestamptz not null default now()
);
alter table public.evidence_scans enable row level security;
alter table public.scanner_health enable row level security;
revoke all on public.evidence_scans,public.scanner_health from public,anon,authenticated;
grant select,insert,update on public.evidence_scans,public.scanner_health to service_role;

create function public.cad_upload_ready() returns boolean language sql stable security definer
set search_path='' as $$
 select exists(select from public.scanner_health where seen_at>now()-interval '10 minutes')
 and auth.uid() is not null
 and (select count(*)<64 and coalesce(sum((metadata->>'size')::bigint),0)<500*1024*1024
      from storage.objects where bucket_id='cad-submissions' and split_part(name,'/',1)=auth.uid()::text)
$$;
revoke all on function public.cad_upload_ready() from public,anon;
grant execute on function public.cad_upload_ready() to authenticated;
create policy "Evidence service availability" on storage.objects as restrictive for insert to authenticated
with check(bucket_id<>'cad-submissions' or ((select public.cad_upload_ready()) and
 lower(name) ~ '\.(fcstd|step|stp|pdf|blend|png|jpg|jpeg|obj|stl|dxf|glb|json)$'));
-- Approval is also gated in the review transaction, even for stale reviewer tabs.
create function app_private.cad_require_clearance() returns trigger language plpgsql
security definer set search_path='' as $$
begin
 if new.project_id between 2 and 5 and new.status='approved' and
    not exists(select from public.evidence_scans where submission_id=new.id and cleared)
 then raise exception 'Evidence has not been cleared' using errcode='23514';end if;
 return new;
end $$;
revoke all on function app_private.cad_require_clearance() from public,anon,authenticated;
create trigger require_cad_clearance before insert or update of status on public.project_submissions
 for each row execute function app_private.cad_require_clearance();
