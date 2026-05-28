# Tasks: CI/CD DevOps Learning Platform

## Review Workload Forecast

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

| Field | Value |
|-------|-------|
| Estimated changed lines | 450-530 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 (Phase 1) → PR 2 (Phase 2) → PR 3 (Phase 3) |
| Delivery strategy | ask-always |

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Node API + Docker | PR 1 | Base: main; standalone, locally testable |
| 2 | CI/CD + promotion + Render | PR 2 | Base: main; after PR 1 merged |
| 3 | Nginx reverse proxy | PR 3 | Base: main; optional, after PR 1 |

---

## Phase 1: Node API + Docker (Local)

- [x] T01 Create `package.json` — express, jest, supertest; scripts: start, test, dev
- [x] T02 Create `src/server.js` — Express app: GET `/`, `/health`, `/version`; uses APP_ENV, PORT, VERSION
- [x] T03 Create `jest.config.js` — testEnvironment: node
- [x] T04 Create `src/server.test.js` — supertest for all endpoints per spec scenarios
- [x] T05 Verify: `npm test` passes — all 4 endpoint tests green
- [x] T06 Create `Dockerfile` — multi-stage: base→dev→production (node:22-alpine), non-root user in production
- [x] T07 Create `.dockerignore` — node_modules, .git, coverage, .env
- [x] T08 Create `docker-compose.yml` — dev (port 3001, APP_ENV=dev) + test (port 3002, APP_ENV=test, runs npm test)
- [x] T09 Create `docker-compose.override.yml` — dev volume mount for hot-reload
- [x] T10 Create `.gitignore` + `.env.example` — standard ignores + APP_ENV/VERSION/PORT templates
- [x] T11 Create `README.md` — Phase 1 setup, local run, docker commands, API reference
- [x] T12 Verify: `node --check src/server.js` syntax OK, `npm test` passes (4/4), Dockerfile validates

---

## Phase 2: GitHub Actions CI/CD + Branch Promotion + Render

- [x] T13 Create `.github/workflows/ci.yml` — trigger: push to general-changes only; jobs: test, build, promote (general-changes→dev + general-changes→test), deploy
- [x] T14 Create `.github/workflows/pr-to-main.yml` — manual workflow_dispatch to open PR test→main
- [x] T15 Create `docs/BRANCHING.md` — branching model documentation
- [x] T16 Create `docs/RENDER_SETUP.md` — step-by-step Render config guide
- [x] T17 Verify: all workflow YAML valid, secrets referenced correctly, README updated
- [x] T18 Update `README.md` — CI/CD flow, secrets setup, branch strategy

---

## Phase 3: Nginx Reverse Proxy (Optional)

- [x] T19 Create `nginx/nginx.conf` — upstreams for dev/test, location /dev/ and /test/ proxy_pass with headers
- [x] T20 Update `docker-compose.yml` — add nginx service with profile proxy, nginx:alpine, 80:80, depends_on dev + test
- [ ] T21 Verify: localhost:80 proxies to api-dev; stopped container returns 502

---

## Summary

| Phase | Tasks | Focus |
|-------|-------|-------|
| Phase 1 | 12 | Node API + Docker (T01-T12) |
| Phase 2 | 6 | CI/CD + promotion + Render (T13-T18) |
| Phase 3 | 3 | Nginx proxy (T19-T21) |
| **Total** | **21** | |

**Order**: Phase 1 first (API must exist). Phase 2 after Phase 1 merged. Phase 3 independent but optional.
