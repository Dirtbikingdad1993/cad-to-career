-- Students may see only the timestamp needed to determine availability.
grant select(seen_at) on public.scanner_health to authenticated;
create policy "Read scanner freshness" on public.scanner_health for select to authenticated using (true);
alter function public.cad_upload_ready() security invoker;
