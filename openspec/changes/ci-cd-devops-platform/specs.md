# Specifications: CI/CD DevOps Platform

> Aggregated delta specs for change `ci-cd-devops-platform`.
> All 6 capabilities are NEW — these are full specs, not deltas.

---

## express-api

### Requirement: Root Endpoint
The system SHALL respond to `GET /` with JSON containing `message` and `environment` fields. The `environment` field MUST reflect the value of `NODE_ENV`.

#### Scenario: Successful root response
- GIVEN the server is running with NODE_ENV=development
- WHEN a client requests `GET /`
- THEN the response status is 200 with `{ "message": "...", "environment": "development" }`

#### Scenario: Missing NODE_ENV
- GIVEN NODE_ENV is unset
- WHEN a client requests `GET /`
- THEN `environment` defaults to `"undefined"`

### Requirement: Health Check Endpoint
The system SHALL respond to `GET /health` with JSON `{ "status": "ok" }` and status 200.

#### Scenario: Healthy service responds
- GIVEN the server is running
- WHEN a client requests `GET /health`
- THEN the response is 200 with `{ "status": "ok" }`

### Requirement: Version Endpoint
The system SHALL respond to `GET /version` with JSON containing `version` from `package.json`.

#### Scenario: Version returned
- GIVEN package.json version is `"1.0.0"`
- WHEN a client requests `GET /version`
- THEN the response is 200 with `{ "version": "1.0.0" }`

#### Scenario: Content-Type is JSON
- GIVEN the server is running
- WHEN a client requests `GET /version`
- THEN the `Content-Type` header is `application/json`

---

## docker-environment

### Requirement: Multi-stage Dockerfile
The system SHALL provide a Dockerfile with `dev` and `prod` stages. The base image MUST be `node:22-alpine`. The prod stage MUST run as a non-root user.

#### Scenario: Dev stage with hot-reload
- GIVEN the Dockerfile exists
- WHEN `docker build --target dev .` is executed
- THEN the dev image starts with hot-reload on port 3001

#### Scenario: Prod stage non-root
- GIVEN the prod stage is built
- WHEN the container runs
- THEN the Node process runs as a non-root user

### Requirement: Docker Compose Dev Service
The system SHALL provide `docker-compose.yml` with a `dev` service on port 3001 with source volume mount.

#### Scenario: Dev environment starts with volume mount
- GIVEN `docker-compose.yml` exists
- WHEN `docker compose up` is executed
- THEN the API is accessible at `localhost:3001` and source changes reload

### Requirement: Docker Compose Test Override
The system SHALL provide `docker-compose.test.yml` overriding port to 3002 and running Jest tests.

#### Scenario: Test environment executes tests
- GIVEN both compose files exist
- WHEN `docker compose -f docker-compose.yml -f docker-compose.test.yml up` runs
- THEN the API runs on port 3002 and Jest completes

#### Scenario: Dev and test ports isolated
- GIVEN dev and test environments start simultaneously
- WHEN both are running
- THEN dev serves on 3001 and test serves on 3002 without conflict

---

## ci-pipeline

### Requirement: Pipeline Trigger
The CI pipeline SHALL trigger on every push to `general-changes`. Pushes to other branches MUST NOT trigger this workflow.

#### Scenario: Push to general-changes triggers pipeline
- GIVEN the workflow is configured
- WHEN a commit is pushed to `general-changes`
- THEN the GitHub Actions workflow starts

#### Scenario: Push to other branches ignored
- GIVEN a branch other than `general-changes`
- WHEN a commit is pushed
- THEN this workflow does not trigger

### Requirement: Ordered Pipeline Stages
The pipeline SHALL execute: install → lint → test → docker build. Any stage failure MUST stop the pipeline.

#### Scenario: All stages pass
- GIVEN the codebase passes lint and tests
- WHEN the pipeline runs
- THEN all four stages complete successfully

#### Scenario: Lint failure stops pipeline
- GIVEN the code has a lint error
- WHEN the pipeline runs
- THEN lint fails and test + docker build are skipped

#### Scenario: Test failure stops pipeline
- GIVEN code passes lint but has a failing test
- WHEN the pipeline runs
- THEN test fails and docker build is skipped

### Requirement: Docker Build Verification
The final stage SHALL build the Docker image. The build MUST succeed for the pipeline to pass.

#### Scenario: Docker build succeeds after passing tests
- GIVEN install, lint, and test stages passed
- WHEN the docker build stage runs
- THEN the image builds successfully

---

## branch-promotion

### Requirement: Auto-merge to Dev and Test
After CI passes, the system SHALL create PRs from `general-changes` to `dev` and `test` and squash-merge them via `gh pr merge`.

#### Scenario: Successful auto-merge
- GIVEN CI pipeline completed successfully on `general-changes`
- WHEN the promotion step runs
- THEN squash merges are created on both `dev` and `test`

#### Scenario: Merge conflict blocks promotion
- GIVEN `general-changes` has diverged from `dev` or `test`
- WHEN auto-merge is attempted
- THEN promotion fails and no partial merge occurs on the conflicting branch

### Requirement: Main Branch Protection
The system MUST NOT create or merge any PR targeting `main`. Promotion to `main` SHALL only happen via manual human-created PR.

#### Scenario: No auto-merge path to main
- GIVEN the workflow is active and CI passes
- WHEN the workflow completes
- THEN no PR is created or merged targeting `main`

#### Scenario: Manual PR to main still works
- GIVEN a developer creates a manual PR from `test` to `main`
- WHEN the PR is approved and merged
- THEN the merge succeeds through normal GitHub review flow

### Requirement: GH_TOKEN Secret Usage
The workflow SHALL use `${{ secrets.GH_TOKEN }}` for all GitHub API operations. The token MUST NOT appear in the repository or logs.

#### Scenario: Token used securely
- GIVEN `GH_TOKEN` is stored as a repository Actions secret
- WHEN the workflow authenticates with GitHub
- THEN it references `${{ secrets.GH_TOKEN }}` and the token is masked in logs

---

## render-deployment

### Requirement: Per-branch Render Services
Three Render services SHALL be configured: `dev` → `dev` branch, `test` → `test` branch, `prod` → `main` branch. Each SHALL auto-deploy on push.

#### Scenario: Dev service deploys from dev branch
- GIVEN a commit is pushed to `dev`
- WHEN Render detects the push
- THEN the dev service redeploys at its assigned URL

#### Scenario: Prod service deploys from main branch
- GIVEN a commit is pushed to `main`
- WHEN Render detects the push
- THEN the prod service redeploys at its assigned URL

#### Scenario: Push to general-changes does not trigger Render
- GIVEN a commit is pushed to `general-changes`
- WHEN no merge to `dev`, `test`, or `main` has occurred
- THEN no Render service redeploys

### Requirement: Free Tier Awareness
Documentation SHALL note the 750-hour/month Render free tier limit. With 3 continuous services (~2,160 hours/month), users MUST be advised to pause idle services.

#### Scenario: Hour budget exceeds free tier
- GIVEN all 3 services run continuously for a full month
- WHEN total hours reach ~2,160
- THEN documentation warns that free tier is exceeded

---

## nginx-proxy

### Requirement: Path-based Reverse Proxy
Nginx SHALL route `/dev/` to port 3001 and `/test/` to port 3002 via `proxy_pass`.

#### Scenario: Dev route proxies correctly
- GIVEN Nginx and both containers are running
- WHEN a request is sent to `/dev/`
- THEN Nginx proxies it to `localhost:3001`

#### Scenario: Test route proxies correctly
- GIVEN Nginx and both containers are running
- WHEN a request is sent to `/test/`
- THEN Nginx proxies it to `localhost:3002`

### Requirement: Graceful Downstream Failure
If a target container is unreachable, Nginx SHALL return `502 Bad Gateway` immediately.

#### Scenario: Dev container down returns 502
- GIVEN the dev container is stopped
- WHEN a request is sent to `/dev/`
- THEN Nginx returns `502 Bad Gateway`

### Requirement: Nginx in Docker Compose
Nginx SHALL be added as a Compose service depending on both API containers.

#### Scenario: Nginx starts after API containers
- GIVEN the Docker Compose configuration
- WHEN `docker compose up` is executed
- THEN Nginx starts only after both dev and test containers are healthy