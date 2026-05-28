# Proposal: CI/CD DevOps Learning Platform

## Intent

Build a hands-on DevOps learning platform from a greenfield Node.js project — demonstrating real CI/CD pipelines, Docker containerization, environment promotion (dev → test → prod), and a disciplined Git Flow. The goal is an educational reference that learners can run, break, and study.

## Scope

### In Scope
- Node.js + Express API (GET `/`, GET `/health`, GET `/version`)
- Jest unit/integration tests
- Multi-stage Dockerfile + Docker Compose (dev and test environments)
- Modified Git Flow: `general-changes → dev → test → main` (main is manual only)
- GitHub Actions: test → build → auto-merge to dev/test
- Render free-tier deployment per environment (dev, test, prod)
- Optional Nginx reverse proxy (Phase 3)

### Out of Scope
- Database layer (no PostgreSQL in initial phases)
- Authentication / authorization
- Monitoring / alerting (beyond Render's built-in)
- Custom domains (Render free tier limitation)
- Multi-region deployments

## Capabilities

### New Capabilities
- `express-api`: GET `/`, GET `/health`, GET `/version` endpoints with structured JSON responses
- `docker-environment`: Multi-stage Dockerfile + Compose overrides for dev and test environments
- `ci-pipeline`: GitHub Actions workflow — lint/test → Docker build → auto-merge to dev/test
- `branch-promotion`: Modified Git Flow with automated PR creation and merge via `gh` CLI
- `render-deployment`: Per-branch Render service configuration (dev, test, main/prod)
- `nginx-proxy`: (Phase 3) Nginx reverse proxy routing to Express API

### Modified Capabilities
None

## Approach

Phased delivery (Approach A from exploration):
- **Phase 1**: Express API + Jest + Dockerfile + Docker Compose. Fully local. Done when `docker compose up` serves all 3 endpoints and tests pass.
- **Phase 2**: GitHub Actions CI/CD — tests → Docker build → auto-merge (`gh pr merge`) to dev → test. Render deploys per branch.
- **Phase 3**: Add Nginx container to Compose; route traffic through proxy to API.

Tech choices: **Jest** (learner-friendly), **single Dockerfile with multi-stage build** (DRY, optimized), **squash auto-merge** (clean history).

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/index.js` | New | Express app entry point |
| `src/__tests__/` | New | Jest test suite |
| `package.json` | New | Deps, scripts (start, test, dev) |
| `Dockerfile` | New | Multi-stage build (dev/prod targets) |
| `docker-compose.yml` | New | Dev orchestration |
| `docker-compose.test.yml` | New | Test environment override |
| `.github/workflows/ci-cd.yml` | New | Full CI/CD pipeline |
| `nginx/` | New (Phase 3) | Nginx config and Compose integration |
| `.gitignore` / `.env.example` | New | Project hygiene files |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Auto-merge conflicts (general-changes vs dev diverge) | Med | Always rebase before push; use `--rebase` strategy |
| Render free tier 750h/month exceeded by 3 services | Med | Document constraint; pause dev/test when idle |
| GitHub PAT leaked in workflow | Low | Store as `${{ secrets.GH_TOKEN }}`; never commit |
| Docker build cache misses slow CI | Low | Ordered Dockerfile instructions + `.dockerignore` |
| Cold starts on Render (~30s) | High | Acceptable for learning; document expected behavior |

## Rollback Plan

- Each phase is independently deployable. Revert = delete the branch or revert the squash commit on dev/test.
- GitHub Actions disabled per workflow file (`on:` triggers can be commented out).
- Render services can be suspended individually without affecting other environments.
- Git history is linear (squash merges) — revert commit is clean and targeted.

## Dependencies

- GitHub repository with branch protection configured
- GitHub PAT with `repo` scope stored as Actions secret (`GH_TOKEN`)
- Render account (free tier) with services linked to dev/test/main branches
- Docker Desktop (local) or Docker daemon on CI runner

## Success Criteria

- [ ] `docker compose up` starts API; all 3 endpoints respond with valid JSON
- [ ] `npm test` passes with ≥1 test per endpoint
- [ ] Push to `general-changes` triggers GitHub Actions pipeline end-to-end
- [ ] Auto-merge lands commits on `dev` and `test` without manual intervention
- [ ] Render deploys update automatically on branch push
- [ ] `main` branch requires manual PR — no auto-merge path exists
- [ ] (Phase 3) All API traffic routes through Nginx with correct status codes
