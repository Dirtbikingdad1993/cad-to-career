# Training dashboard pilot — outreach and evaluation kit
Status: prospecting assets only; **0 real participating organizations confirmed**

## Who to approach first
Two community or technical education programs offering drafting, manufacturing or workforce training, and two or three small fabrication, mechanical-design or product businesses. Prioritize an instructor/manager who can approve a small test and give weekly feedback. Do not use student data before a privacy review and signed agreement.

## Discovery note (copy and customize; never send without a verified contact)
Subject: Early pilot: evidence-based CAD training dashboard

Hello,

I'm developing CAD to Career, a free CAD learning platform where students build real drafting and product-design portfolio pieces. I am looking for a small group of schools and employers to help evaluate an optional training dashboard focused on learner progress and independently reviewed project evidence.

The current dashboard is a demonstration with synthetic data, not a live student-reporting or billing service. Would you be available for a 20-minute walkthrough and feedback session? We can discuss what data would be useful, privacy requirements, and whether a limited training pilot could fit your organization.

The lessons remain free for individual learners. Any future organization service would be opt-in and separately contracted.

Thanks,
CAD to Career

## 20-minute interview script
1. What CAD or drafting training does your team currently buy or manage?
2. How do you distinguish attendance, knowledge checks, and demonstrated ability to create a deliverable?
3. Which evidence (drawing, native model, dimensions, tolerance review) would be credible to you?
4. Which reporting metric would change a purchase or training decision?
5. What learner privacy, training record retention and access requirements apply?
6. What would make a 4–6 week, 5–20 learner pilot useful?
7. Would you budget for this if it produced that outcome? Who decides?

## Prospect tracking columns
Organization | Type | Contact | Permission to contact | Date contacted | Response | Walkthrough | Pilot agreement | Participants | Privacy review | Buyer value | Renewal intent

All fields initially blank. Do not populate confirmed success based on synthetic dashboard metrics.

## Pilot test cases
- Organization admin sees only its own cohort, including exports; a learner enrolled in two organizations has correct visibility for both.
- Reviewer submits an evidence decision with an audit trail; organization sees summary without private source files.
- Learner leaves a paid organization; free personal account and portfolio remain intact.
- A certificate revoked by the platform stops verifying publicly.
- Export never contains emails, raw tokens, signed storage URLs or individual performance unless separately authorized.
- 360px mobile use by instructors: account controls, stats, download and screen reader names.

## Washington prospect list · December 11, 2026

No outreach, agreement or permission is recorded. These are public institutional contacts for qualification after issue 10 passes. Confirm company size, training authority and the current contact before seeking outreach permission. Do not share a learner file or name in discovery.

| Prospect | Public contact route | First question |
|---|---|---|
| [Big Bend Community College](https://www.bigbend.edu/academics/programs/manufacturing-and-process-technology.html) | Manufacturing and Process Technology, manufacturing@bigbend.edu, 509-793-2265 | How much staff time goes into checking class progress and practical tasks each week? |
| [Wenatchee Valley College](https://wvc.edu/_migration/2026-02-17/learn/programs/industrial-technology/contacts.html) | Machining program, 509-682-6424. Reconfirm the migrated directory entry. | Would a measured plate plus an independently reviewed project support a machining course? |
| [Busby Manufacturing](https://www.busbymfg.com/) | Moses Lake office, 509-765-1313 | Which dimensions or revision errors slow the drawing handoff to fabrication? |
| [GCBM LLC](https://www.gcbmtech.com/) | Moses Lake office, 509-761-9926 | Could a parametric CAD exercise help your team evaluate a manufacturing handoff? |

## Private reporting and pilot plan

The public `/pilot/` contains only fictional records. Signed-in users can separately open **Account settings → Training groups**. The production course remains free. No organization has been activated by this release.

1. **Before recruiting** — finish issue 10, then get permission to contact specific prospects. Ask the seven questions above. Obtain a signed agreement covering purpose, support, approved participants, staff access, withdrawal, exports, incident handling and destruction. Record an internal case reference only. Agree on a four-to-six-week window and a weekly instructor time baseline.
2. **Provision** — a trusted database operator creates an organization in `training_private.organizations` and a disabled cohort in `training_private.cohorts` with a unique label, exact timestamps and agreement reference. Resolve each seat against its independently confirmed account. Insert only the relevant cohort ID, user ID and seat role in `training_private.seats`. Never set learner consent on their behalf. The two roles are `learner` and `instructor`. Each group requires a separate seat. Do not add an instructor to reviewer memberships. Verify the roster against the agreement, run `tests/db/training-rollback.sql` and enable only the approved cohort.
3. **Week 1** — confirm access and voluntary opt-in with at least five learners per organization. Below five, no totals or download are available. Use only the agreed fixed cohorts. Avoid overlapping groups or repeated comparisons that could identify a learner.
4. **Weeks 2–4** — learners use the course and submit work as usual. A separate reviewer follows the standard rubric. Only post-consent official passes, server-verified plates and independently approved projects count. Instructors record minutes spent weekly and issues encountered. CSV rechecks permission and contains four numbers. Store it only where the agreement permits. A withdrawn participant is excluded from future totals.
5. **Closeout by week 6** — record baseline and final minutes, aggregate outcomes, buyer rating and whether an authorized buyer would renew at a proposed price. Record declines too. Require at least two independent renewal-intent buyers before planning a paid rollout. There is no automatic billing.
6. **Exit** — disable the cohort immediately for early termination. Access expires automatically at the end timestamp. Delete individual seats on departure. Delete the cohort and its cascading seats by 30 days after the end, or sooner under the agreement. Confirm export disposal with the instructor. Keep a private completion log with a case ID. Removing a cohort preserves the learner's free account. Deleting an account cascades its seats. No schedule is needed until an agreement exists. Set and verify the purge reminder before enabling any group.

Run the database tests with `node --test tests/db/training.test.cjs`. The same rollback script also checks the actual migrated database with temporary learners, instructors and a separate reviewer. Production staff should never use the public demo to store training records.
