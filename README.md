# PropertySphere

PropertySphere is an educational property listings, rental lifecycle and facility management platform starter implementation for the Orion LMS advanced project brief.

## Design
- `apps/web`: Next.js App Router dashboard with responsive, custom visual design.
- `apps/api`: Express REST API, Prisma data layer, JWT authentication and role checks.
- `apps/analytics`: FastAPI portfolio metrics and Haversine-based nearby search.
- `docs`: architecture, assessment evidence matrix, OpenAPI starter contract, incident playbook and Postman collection.

## Prerequisites
- Node.js 20.9+ (Node 22 recommended)
- npm 10+
- Python 3.11+
- Docker Desktop with Compose
- Git

## Local setup (Windows PowerShell)
```powershell
Set-Location "$HOME\Downloads\PropertySphere_Project\PropertySphere"
Copy-Item .env.example .env
npm install
docker compose up -d postgres redis
npm run db:generate
npm run db:migrate -w @propertysphere/api
```

Run the API and web app in separate terminals:
```powershell
npm run dev -w @propertysphere/api
```
```powershell
npm run dev -w @propertysphere/web
```
Run analytics:
```powershell
Set-Location ".\apps\analytics"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Open:
- Web: http://localhost:3000
- API health: http://localhost:4000/health
- Analytics docs: http://localhost:8000/docs

## Docker
The compose file provides PostgreSQL, Redis, Express API, FastAPI and Next.js containers. Before first run, copy `.env.example` to `.env`. For production, replace all development credentials, use managed secrets, private networking, HTTPS, backups and separate environments. Review Docker build contexts and test the complete stack before deployment.

## Tests
```powershell
npm test
Set-Location ".\apps\analytics"
pytest -q
```
The API test suite includes basic health, validation and not-found checks. Analytics tests cover health, metric calculation, validation and nearby search. These are starter tests, not complete acceptance coverage.

## Security and known limitations
- Change all example secrets before use. Never deploy with the fallback JWT secret.
- Refresh token rotation/revocation, email verification, password reset, full resource-level authorization and document ACLs need implementation.
- The current web dashboard uses sample portfolio metrics and local demo interactions; it is not yet wired to the API.
- Integrations (maps, object storage, e-sign sandbox, payment sandbox and notifications) are documented as future adapters, not live integrations.
- Redis is provisioned but BullMQ workers and retry/dead-letter handling remain to be implemented.
- Lease overlap check in the API is not fully race-safe by itself. Add the documented PostgreSQL exclusion constraint before production.
- Complete all outstanding items in `docs/ASSESSMENT-MATRIX.md` and capture actual test/deployment evidence before claiming all assessments passed.

## Deployment guidance
Choose free tiers only after checking current limits and availability. A practical low-cost split is a static/Next hosting provider for the web app, a container host for API/FastAPI, and managed PostgreSQL/Redis. Do not expose PostgreSQL publicly. Configure HTTPS, environment secrets, health checks, backups and monitoring. This repository does not include provider-specific deployment secrets or claim a live deployment.
