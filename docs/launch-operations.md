# CAD to Career operations

## Privacy requests

Check the published contact mailbox each business day. Record receipt, request type and a case ID in the private support log. Never ask for a password. Verify control of the account through its registered address and a signed-in confirmation. Escalate disputed ownership. Start the 30-day deadline on verification and set reminders for days 7, 21 and 27.

For exports, collect only the verified account’s profile, workspace, results, decisions, submissions, private tutor data (cad_tutor_memory) and owned files. Exclude question keys, internal notes and other accounts. Deliver privately using an expiring authenticated link. Confirm receipt before closing.

For deletion, confirm scope, offer export first, disable public sharing and revoke certificates. End sessions, inventory owned objects in cad-submissions and remove them through the Storage API before deleting the Auth account. Confirm deletion of cad_tutor_memory after the account deletion cascade. Check foreign keys on reviewer records before deleting a reviewer. Verify that related private records and files are gone and that former public links return no valid record. Confirm completion by email. Keep a minimal case log, never student designs. Reapply completed deletions following backup restoration.

## Reviews

Use a separate confirmed reviewer account. Never review your own submission. Check the queue each working day. Record strengths, a measurable correction and the evidence reviewed. Assess geometry and requirements (40), editable design intent (25), communication and deliverables (20), and documented checks (15). Require 80 for projects 2–4 and 85 for the capstone. Request a new submission for missing evidence. Never open uncleared files.

## Release and recovery

Run the checks workflow and tests/db/launch-rollback.sql in an isolated session. The SQL creates temporary fixtures and must finish with rollback. Test signup and recovery on two unrelated email providers. Verify two devices retain disjoint progress after reconnecting. Verify an issued test certificate anonymously before and after revocation. Do not grant test credentials to real learners.

On a serious regression, roll Vercel back to the last verified deployment, preserve logs and suspend affected writes. Restore databases to an isolated environment first. Reconcile recent changes and completed deletions before promotion. Check login, workspace, official grading and privacy controls before reopening. See docs/incident-response.md.

## Evidence screening

Run scripts/scan_evidence.py every five minutes on a restricted Linux worker with Python 3, current ClamAV signatures under /var/lib/clamav and an isolated secret supplied as SUPABASE_SERVICE_ROLE_KEY. Never put that key in the public application, Git or a command line. Restrict outbound access to the project. Use a single worker and alert on nonzero exit, blocked records, a stale heartbeat or queue age over 15 minutes. No worker means uploads stay paused. Confirm the 25 MiB limit per file, 90 MiB combined, scanner heartbeat, rejection of mismatched types and isolation of pending evidence before inviting students. Quotas check existing usage before admission and are not a hard byte reservation. Investigate quarantined files without opening them. Check orphan reports against submissions before any authorized Storage API cleanup.

Follow the [credential revocation procedure](credential-revocation.md) for invalid awards, appeals and verified deletion requests.

### Screening service on an approved worker

The repository includes `ops/cad-evidence.service` and `ops/cad-evidence.timer`. No host or service credentials are provisioned by the application build. Use an isolated Linux host with systemd, Python 3, [ClamAV](https://docs.clamav.net/manual/Usage/Scanning.html), working signature updates and restricted outbound traffic. Keep the worker and its dependencies patched. Give the scanner read access to current signatures. Never place credentials on the command line or in repository files.

1. Run `python3 -B tests/scanner.py` and `systemd-analyze verify ops/cad-evidence.service ops/cad-evidence.timer`. The tests simulate engine responses. Check the installed engine and definitions separately with a harmless reference file and the provider’s standard test procedure in isolation. Do not write a production heartbeat by hand.
2. Install the reviewed script, root-owned and read-only to the service, at `/opt/cad-evidence/scan_evidence.py`. Install both units under `/etc/systemd/system/`. Use a private secret manager to create root-only `/etc/cad-evidence/worker.env` with mode 0600 and the worker's `SUPABASE_SERVICE_ROLE_KEY`. The scanner is pinned to the CAD to Career project. Never point tests at student records.
3. Enable only after the operator has verified access controls, monitoring and the private review workflow. Reload systemd and start the timer. Check service status, the recent heartbeat, permitted upload sources and all rejection paths with authorized test work. Logs omit filenames and account IDs.
4. On failure stop both units and check that the heartbeat ages out within ten minutes. Preserve quarantine. Investigate stalled jobs and check for a growing review queue. Do not approve an item without clearance. Rotate any compromised credential in the private console.
