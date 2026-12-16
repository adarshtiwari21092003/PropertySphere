# Data model overview

```mermaid
erDiagram
 USER ||--o{ PROPERTY : owns
 PROPERTY ||--o{ UNIT : contains
 PROPERTY ||--o{ LISTING : advertises
 LISTING ||--o{ INQUIRY : receives
 USER ||--o{ INQUIRY : submits
 USER ||--o{ APPLICATION : submits
 UNIT ||--o{ LEASE : has
 USER ||--o{ LEASE : rents
 LEASE ||--o{ RENT_SCHEDULE : schedules
 LEASE ||--o| DEPOSIT : secures
 LEASE ||--o{ PAYMENT : receives
 PROPERTY ||--o{ MAINTENANCE_REQUEST : needs
```

The Prisma schema is the source of truth. Regenerate this diagram when schema relationships change.
