# render-deployment Specification

## Purpose

Three Render free-tier services (dev, test, prod), each watching its respective branch and auto-deploying on push.

## Requirements

### Requirement: Per-branch Render Services

Three Render services SHALL be configured: `dev` watching the `dev` branch, `test` watching the `test` branch, and `prod` watching the `main` branch. Each service SHALL auto-deploy on push to its watched branch.

#### Scenario: Dev service deploys from dev branch

- GIVEN a commit is pushed to `dev`
- WHEN Render detects the push
- THEN the dev service redeploys at its assigned Render URL

#### Scenario: Prod service deploys from main branch

- GIVEN a commit is pushed to `main`
- WHEN Render detects the push
- THEN the prod service redeploys at its assigned Render URL

#### Scenario: Push to general-changes does not trigger Render

- GIVEN a commit is pushed to `general-changes`
- WHEN no merge to `dev`, `test`, or `main` has occurred
- THEN no Render service redeploys

### Requirement: Free Tier Awareness

The README or documentation SHALL document the 750-hour/month Render free tier limit. With 3 services running continuously (~2,160 hours/month), users MUST be advised to pause dev and test services when idle.

#### Scenario: Hour budget exceeds free tier

- GIVEN all 3 services are running continuously for a full month
- WHEN total hours reach approximately 2,160
- THEN the documentation warns that free tier is exceeded and advises pausing idle services