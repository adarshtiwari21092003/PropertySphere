# Incident simulation playbook

Use synthetic data only. Run each exercise in a disposable local environment and record logs, before/after state, root cause, fix and regression test.

1. **Incorrect availability:** compare listing state with active leases for the unit; verify date ranges and stale cache invalidation.
2. **Duplicate application:** submit the same applicant/unit pair twice; verify the database unique constraint returns a safe conflict.
3. **Rent payment mismatch:** compare payment reference, amount, lease and rent schedule; reconcile idempotently and retain an audit record.
4. **Document exposure:** verify every document request checks owner/tenant/lease relationship server-side; never use public object URLs for private documents.
5. **Failed lease workflow:** attempt activation from DRAFT and overlapping ACTIVE dates; confirm safe 409 responses and add regression tests.

Do not run these scenarios against real tenant data or a live payment account.
