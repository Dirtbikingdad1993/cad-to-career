# Early affiliate partnerships — research and outreach
Research date: 2026-11-13 · **no applications, agreements or commissions confirmed**

## Program candidates to verify and apply for

| Candidate | Curriculum fit | Current public evidence | Next action | Status |
|---|---|---|---|---|
| Autodesk / CJ Affiliate | Fusion training and paid professional-license upgrade decisions | Autodesk lists an affiliate program via CJ: https://www.autodesk.com/in/affiliate-program/faq | Check USA eligibility, the product list and allowed education claims; apply when program requirements are met | Not applied |
| Prusa Research | Optional physical prototyping / 3D printing projects | Official program: https://partner.prusa3d.com/affiliates/ | Review geography, payout and content-policy requirements before applying | Not applied |
| Bambu Lab / Awin | Prototyping with desktop printers and materials | Listed merchant page: https://ui.awin.com/merchant-profile/46345?setLocale=en_GB | Verify publisher eligibility and applicable storefront program; do not confuse cashback referral schemes with commissions | Not applied |
| PCBWay | Prototype fabrication for advanced projects | Older official support page: https://www.pcbway.jp/helpcenter/promotions/Do_you_have_an_Affiliate_Program_.html | Confirm that a suitable program remains open in the US before any application | Unverified / not applied |

The existence of public program listings does not mean CAD to Career is approved or eligible. Terms and rates can change.

## Partnership operating rules

1. Keep **FreeCAD, Blender, LibreCAD, free exercises and no-cost learning paths** prominent even when a commercial recommendation has an affiliate option.
2. Recommend only products that genuinely match lesson or project needs. No fake reviews, no pay-to-pass requirements and no affiliate purchases as a prerequisite.
3. Disclose near every affiliate link: *“This is an affiliate link. CAD to Career may earn a commission if you buy, at no extra cost to you. You do not need to purchase anything to complete the free course.”*
4. Label sponsored content separately from independent curriculum. Vendors never approve learner competencies or issue certificates.
5. Obtain privacy-compliant consent if tracking requires cookies. Never place affiliate tracking into authentication or project evidence URLs.
6. Measure actual net commission after refunds and compliance costs; do not assume it pays fixed expenses.
7. Review FTC endorsement guidance and platform/network policies before publishing links.

## Outreach template
Subject: CAD to Career education affiliate / maker partnership inquiry

Hello,

CAD to Career is developing a free, project-based CAD learning platform for beginners progressing toward practical 2D drafting and 3D product design. We publish tool comparisons and optional project resources while keeping all core lessons free.

I'd like to confirm whether your current affiliate or educator partner program accepts a US-based education platform, which products qualify, and what disclosure or brand restrictions apply.

We are not requesting student data or preferential competency assessment. Our editorial recommendations will stay independent of any referral arrangement.

Thank you,
CAD to Career

## Revenue and tracking review
Track applications, approvals, links used, clearly disclosed clicks, purchases (only when provided by the approved partner), refunds, net receipts and the percentage of platform revenue from affiliates. Prioritize B2B training services and other diversified sources so ads and affiliate income cannot become a dependency.

## US publisher review · December 11, 2026

No submission or consent to terms is recorded. All rates and attribution windows below are public offer descriptions. Confirm the current US contract, permitted education claims and qualifying purchases before accepting a program. Keep all billing, tax and application details private.

| Candidate | What a prospective publisher can verify | What still needs a network decision |
|---|---|---|
| [Autodesk](https://www.autodesk.com/affiliate-program/overview) via [CJ](https://www.autodesk.com/affiliate-program/faq) | The US site invites applications, advertises commissions starting at 7% and a 60-day cookie, and directs publishers to CJ. | Confirm approved domains, US product exclusions, education traffic, actual rate, payout method and threshold with CJ. |
| [Prusa](https://partner.prusa3d.com/affiliates/) | The [FAQ](https://partner.prusa3d.com/affiliates/faq.php) and landing page describe 3%, 30 days, monthly bank payouts at a $100 minimum and exclusions for coupon or cashback sites. | Confirm US publisher and bank eligibility, qualifying SKUs, reversals and currency. |
| [Bambu Lab on Awin](https://ui.awin.com/merchant-profile/46345?setLocale=en_GB) | The listed offer describes 15 days and variable product rates. | Verify the US merchant ID, storefront, application costs if any, payout thresholds and the US rate card. A UK locale listing alone cannot establish these. |
| [PCBWay](https://www.pcbway.com/helpcenter/promotions/Do_you_have_an_Affiliate_Program_.html) | An older program page mentions a publisher portal. The separate [referral program](https://www.pcbway.com/helpcenter/promotions/How_does_the_referral_program_work_.html) awards coupons. | Require written confirmation of current US cash affiliate availability, attribution, withdrawal, currency and reversals. Exclude coupons from revenue. |

### Publication and reconciliation

Only after explicit approval, place “CAD to Career may earn a commission if you buy through this link” visibly next to each commercial link. Mark the link `rel="sponsored noopener"`. Offer the corresponding free course or software link in the same section. No commercial clicks are needed for any lesson or grade. No referral links have been inserted.

Keep one private JSONL file outside the repository. Run `node scripts/affiliate-ledger.mjs /private/path/events.jsonl`. Each event has a globally unique opaque `id`, `partner` (autodesk-cj, prusa, bambu-awin or pcbway), `day` (YYYY-MM-DD), `type` and integer USD `cents`. A referral uses zero cents. For a commission, record only the amount credited by the partner. A refund uses a positive amount and a `ref` matching the original commission ID. Process adjustments after the original commission, including adjustments from later quarters. Do not include order details, user IDs, email or student data. The tool rejects duplicates, excessive reversals, unknown fields and advertising events.

Reconcile quarterly per network with the private payout statements. Keep ads, coupon credits and bank receipts separate. Sum gross commission less reversals and review the impact on editorial independence. Re-check the US program terms and remove links if they no longer serve learners. An empty file produces no activity.
