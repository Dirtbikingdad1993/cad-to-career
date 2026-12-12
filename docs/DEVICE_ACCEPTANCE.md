# Real-device acceptance

Use two consenting testers, two separate email addresses and the live application. At least one address must be outside the Supabase organization. Keep this run private. Store only the date, build SHA, browser versions, device class, anonymous tester letter, pass or fail, and a short failure description. Never post passwords, links from email, account data, signed URLs, tokens or private designs to an issue.

## Checks for issues 2, 4 and 7

1. On Android Chrome, open [registration](https://cad-to-career.vercel.app/#/register) for learner A. Confirm the email arrives and opens the production domain. Sign out. Reject an incorrect password, then sign in with the correct one. Repeat on a desktop browser as learner B.
2. Each learner independently completes [lessons 1–4](https://cad-to-career.vercel.app/#/courses). Choose a wrong answer once. Confirm the explanation helps, correct it, do the practical task, then confirm. Record four lessons in the dashboard. Practice scores alone must never grant a certificate.
3. In the [2D lab](https://cad-to-career.vercel.app/#/lab/2d), enter a 120 × 70 mm plate at (0, 0). Change the width to 99, apply and undo. Place Ø8 mm holes with centers at (15, 15), (105, 15), (15, 55) and (105, 55). Check for 100/100. For learner B change the first diameter to 9 mm and keep it that way temporarily. Check for specific feedback. This makes the two saved drawings distinguishable.
4. Test pinch zoom and pan, select a hole by touch, edit a coordinate with the numeric keypad, undo, fit and validate. Use keyboard-only navigation on desktop. In TalkBack and a desktop screen reader, check the skip link, field names, visible focus, quiz feedback and grade announcements. No control should block the next step.
5. Disconnect learner A, make one practice edit, reconnect and confirm that the save finishes. In [Settings](https://cad-to-career.vercel.app/#/settings) choose **Save online now**. Wait for Cloud saved on both accounts. Sign out and refresh. Verify no learner drawing, private records or reviewer controls appear as a guest.
6. Swap devices and sign in to the corresponding accounts. A must see four completions and the Ø8 plate. B must see four completions and the Ø9 error. Correct B, regrade, save, sign out and sign in again to confirm the correction. A must remain unchanged. Confirm neither student can access the review queue.
7. On each platform use the forgotten-password flow. The new email must return to the production reset page. Change the password, sign out, reject the old one and accept the new one. Confirm the correct model and progress again. Have the owner review the redacted results before closing issue 7.

## Additional gates for issues 10 and 15

- Verify sender authentication, Auth Site URL and allowlist in the private console. Verify the active scanning worker and blocked-file handling before accepting evidence.
- Submit Project 1 with incorrect geometry and verify rejection by the server. Correct it and check official credit. Confirm that an imported local practice file grants no credit.
- Complete the official core assessments and submit actual work for projects 2–5. Have a separate reviewer request changes and approve the new submission with the rubric. Test private file denial for a different learner and expired links. Check review history, capstone minimum of 85, and that neither learner can decide their own review.
- Use a consenting test graduate who has met the requirements. Check the issued credential and QR link, unknown ID, temporary failure in an isolated test, public fields, private portfolio default, opt-in and withdrawal. Follow [the revocation procedure](credential-revocation.md) for an authorized test award only. Never revoke a real learner’s valid credential for QA.
- Verify the operator’s inbox, deletion procedure, monitoring, alert delivery and recovery. Record any accessibility or privacy defects with redacted steps to reproduce.

## Private run record

| Observation | A on Android | A on desktop | B on desktop | B on Android |
|---|---|---|---|---|
| Date, browser, build | | | | |
| Confirmation and password change | | | | |
| Four lessons, feedback and practical tasks | | | | |
| Exact input, zoom, selection, undo and grade | | | | |
| Offline edit and save | | | | |
| Sign-out, restore and isolation | | | | |
| Keyboard or screen reader | | | | |
| Review, file access and credential cycle | | | | |

Record the owner’s review date separately. A blank observation remains pending.
