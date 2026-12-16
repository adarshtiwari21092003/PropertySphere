# PropertySphere — Assessment Evidence Matrix

This matrix maps the 15 Orion LMS assessments to the implementation in this repository. A listed code location is evidence of an implementation scaffold, not proof of a production integration or passing assessment. Run the documented checks and capture the resulting output before submission.

| # | Assessment | Current implementation/evidence | Remaining verification or work |
|---|---|---|---|
| 01 | Property frontend | `apps/web/src/app/page.tsx`, `globals.css` | Connect screens to live API; add full owner/broker/tenant portals and Playwright flows |
| 02 | Property backend APIs | `apps/api/src/app.ts` | Complete units, visits, applications, payments, rent and document endpoints |
| 03 | Relational database | `apps/api/prisma/schema.prisma` | Generate and apply migrations; add seed and DB integration tests |
| 04 | Authorization | JWT auth and role middleware in `apps/api/src/app.ts` | Add resource-level policy tests for every route and document access |
| 05 | Python analytics | `apps/analytics/main.py` | Benchmark with representative data; validate assumptions with evaluator |
| 06 | Geospatial search | Haversine `/search/nearby` | Replace approximation with PostGIS if required; add area aggregation |
| 07 | Rental lifecycle | Lease state checks and activation endpoint | Add approval, visit, renewal, rent-due jobs and full state transition tests |
| 08 | Integrations | Integration boundaries documented | Maps, object storage, e-sign sandbox, payment sandbox and notifications are not connected yet |
| 09 | Docker stack | `docker-compose.yml`, service Dockerfiles | Build and run on target machine; add worker service and persistent backup test |
| 10 | Git collaboration | Git-ready repository structure | Configure protected branches, PR review and release tags in GitHub |
| 11 | CI/CD | `.github/workflows/ci.yml` | Add lint, security scan, container build and deployment secrets/environments |
| 12 | Workflow testing | API and analytics starter tests | Add DB-backed concurrency, duplicate, deposit, renewal and failure-path tests |
| 13 | API documentation | `docs/openapi.yaml`, Postman collection | Keep generated spec synchronized with implemented routes |
| 14 | Deployment | Deployment guide | Deploy services, HTTPS, private database, backup and monitoring |
| 15 | Incident simulation | `docs/INCIDENT-PLAYBOOK.md` | Reproduce scenarios against a running environment and attach regression evidence |

## Evidence capture checklist
- [ ] Screenshots for each role and key workflow.
- [ ] API test run and Python pytest output.
- [ ] Database migration and seed output.
- [ ] Docker Compose health output.
- [ ] GitHub Actions successful run.
- [ ] Live HTTPS URLs and health checks.
- [ ] Incident reproduction, root cause, fix and regression test.
