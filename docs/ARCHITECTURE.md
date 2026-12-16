# Architecture

```mermaid
flowchart LR
  Browser[Next.js App Router] -->|HTTPS / JSON| API[Express REST API]
  API --> DB[(PostgreSQL / Prisma)]
  API --> Cache[(Redis)]
  API --> Analytics[FastAPI Analytics + Geo Search]
  API --> Integrations[Sandbox Integration Adapters]
  Worker[BullMQ Worker - planned] --> DB
  Worker --> Notify[Notification Provider - planned]
```

## Ownership
- Express API owns users, properties, units, listings, inquiries, applications, leases, rent, deposits, payments, maintenance and audit records.
- PostgreSQL is the authoritative system of record.
- FastAPI receives validated analytics/search payloads and returns derived results; it does not own authoritative property data.
- Redis is a cache/queue substrate. Do not treat cache contents as authoritative.

## Domain integrity
- Lease activation requires `PENDING_SIGNATURE`, representing prior approval and contract-signature workflow.
- The API checks for date-overlapping active leases before activation.
- **Production hardening required:** add a PostgreSQL exclusion constraint (using a migration and `btree_gist`) on `(unit_id, daterange(start_date, end_date, '[]')) WHERE status='ACTIVE'` to make overlap prevention concurrency-safe. A read-then-write check alone can race under concurrent requests.
- Add idempotency keys to payment and webhook endpoints before integrating a payment provider.
