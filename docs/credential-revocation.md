# Revoking a CAD Foundations credential

A learner can unpublish a portfolio, hide a credential link or rotate a portfolio URL without changing the underlying certificate. Only an authorized database operator may revoke a certificate. The public verification page reflects the current record.

1. Accept requests through the contact on the privacy page. Create a restricted case with an ID, date and reason. Never request passwords. Confirm ownership by registered email and a signed-in confirmation for account requests. A third-party report starts an investigation and does not establish ownership.
2. Match the credential ID, holder account and program to the original record. Check the original assessment and decision history. Obtain an independent review for a disputed score or suspected misconduct. Give the holder a chance to respond. For verified account deletion follow [the deletion procedure](launch-operations.md) within 30 days.
3. Document the decision, authorizing operator and evidence references in the restricted case log. Avoid copying student files. For a confirmed invalid award or verified withdrawal, use a privileged, parameterized PostgreSQL client. Bind the certificate UUID as $1 and verified holder UUID as $2. Run the following inside one transaction.

```sql
begin;
with withdrawn as (
  update public.certificates
     set revoked_at = now()
   where id = $1::uuid and user_id = $2::uuid
     and program_code = 'cad-foundations' and revoked_at is null
   returning id, user_id, revoked_at
), unlinked as (
  update public.portfolio_profiles p
     set shared_certificate_id = null, updated_at = now()
    from withdrawn w
   where p.shared_certificate_id = w.id and p.user_id = w.user_id
   returning p.user_id
)
select id, revoked_at, (select count(*) from unlinked) as links_removed from withdrawn;
```

4. Check that exactly one matching award was returned and zero or one links removed. Commit only after that check. Otherwise roll back and investigate an incorrect ID, an already revoked award or a concurrent change. Preserve the decision timestamp in the case log. Do not delete an award to bypass the unique program constraint.
5. In a signed-out browser open the QR destination `/verify?id=<uuid>`. Expect an invalid, revoked record with no name, or no matching record following account deletion. Refresh the public profile to ensure there is no certificate link. Check that the signed-in certificate page no longer offers printing or issuance. Missing network access is inconclusive. Downloaded files and printed copies cannot be recalled.
6. Notify the holder privately with the reason, effective date and appeal route through the published contact. Route appeals to an independent operator. Document a decision before correcting an erroneous revocation. Restoration needs an operator review and fresh portfolio consent. No automatic replacement is issued. Keep records only under the published retention policy.

For release testing use disposable credentials in an isolated environment. Exercise both directions of the consent switch, a mismatched account, duplicate revocation and anonymous verification. Never withdraw a real award as a test.
