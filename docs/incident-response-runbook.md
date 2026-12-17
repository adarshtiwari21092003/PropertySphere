# PropertySphere Incident Response and Recovery Runbook

## 1. Purpose
Document detection, response, recovery, and verification procedures.

## 2. Simulated Incident
Scenario: PropertySphere API becomes unavailable because its database connection fails.

This is a tabletop simulation. No production service or database is intentionally disrupted.

## 3. Detection
Check:
- GET /health
- GET /api/v1/health/ready
- API deployment logs
- Database connectivity

## 4. Impact Assessment
Potential impact:
- Users cannot access property data.
- Property updates and applications may fail.
- Existing database records must remain protected.

## 5. Response and Containment
1. Confirm the incident using health endpoints.
2. Check deployment and database logs.
3. Identify the last successful deployment.
4. Avoid destructive database operations.
5. Notify affected stakeholders.

## 6. Recovery
1. Verify database availability and connection configuration.
2. Correct the failed deployment or configuration.
3. Redeploy the last known-good application version if required.
4. Confirm database connectivity.
5. Verify API health and critical application routes.

## 7. Recovery Verification
- API health returns HTTP 200.
- Database readiness reports connected.
- Authentication remains protected.
- Property APIs respond as expected.
- CI pipeline passes.

## 8. Rollback
Use the hosting provider's deployment history to redeploy the last known-good version.
Do not run destructive database migrations during incident response.

## 9. Prevention
- Maintain automated CI tests.
- Monitor API and database readiness.
- Review deployment logs.
- Keep recovery procedures documented.