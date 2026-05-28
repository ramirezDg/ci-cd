# Design: CI/CD DevOps Learning Platform

## Technical Approach

Greenfield Node.js Express API delivered in 3 phases. Phase 1 builds the app + Docker foundation locally. Phase 2 adds GitHub Actions CI/CD with automated branch promotion to dev/test and Render deployments. Phase 3 layers Nginx reverse proxy. All environments use the same Docker image; behaviour diverges via `APP_ENV`.

## Architecture Decisions

| Decision | Options | Tradeoffs | Choice |
|---|---|---|---|
| **Test framework** | Jest, Vitest, node:test | Vitest faster but ecosystem smaller; node:test zero-deps but limited | **Jest** — learner familiarity, snapshot testing, no performance concern at this scale |
| **Docker strategy** | Single multi-stage, separate Dockerfiles, compose-only | Separate = duplication; multi-stage = build deps isolated + thin prod | **Single multi-stage Dockerfile + compose overrides** — DRY, one image, env vars drive config |
| **Auto-merge strategy** | `gh pr merge --squash`, `git merge --ff-only`, rebase | Squash = clean linear history, rebase risks conflicts; ff-only loses PR context | **Squash** — one commit per promotion, clean history, easy rollback |
| **Render deploy trigger** | Deploy Hook URL, branch auto-deploy, manual | Branch auto-deploy = simplest for native integration; hooks = more control | **Branch auto-deploy** for dev/test (simpler), **Deploy Hook** as backup trigger for manual deploys |
| **Base image** | node:22-alpine, node:22-slim, node:22-buster | slim/buster = bigger (200MB+); alpine = ~50MB unbuilt | **node:22-alpine** — minimal attack surface, smallest image |

## File Structure

```
ci-cd/
├── src/
│   ├── index.js              # Express app entry point
│   └── __tests__/
│       └── index.test.js     # Jest: GET /, /health, /version
├── package.json              # Deps: express, jest, supertest
├── jest.config.js            # Test env: node
├── Dockerfile                # Multi-stage: build → prod (node:22-alpine)
├── docker-compose.yml        # Dev: api-dev (port 3001), APP_ENV=development
├── docker-compose.test.yml   # Test: api-test (port 3002), APP_ENV=test, runs npm test
├── .dockerignore             # node_modules, .git, coverage
├── nginx/
│   └── default.conf          # Phase 3: upstream api → location / proxy_pass
├── .github/
│   └── workflows/
│       └── ci-cd.yml         # CI/CD pipeline (test → build → auto-merge → deploy)
├── .gitignore
├── .env.example              # APP_ENV, PORT templates
└── README.md
```

## API Contracts

| Endpoint | Method | Response (200) | Notes |
|---|---|---|---|
| `/` | GET | `{"message":"Hello from {APP_ENV}","env":"{APP_ENV}","version":"1.0.0"}` | Reads APP_ENV from process.env |
| `/health` | GET | `{"status":"ok","uptime":{process.uptime()}}` | No dependencies |
| `/version` | GET | `{"version":"1.0.0","node":"{process.version}"}` | Static version from package.json |

**Env variables**: `APP_ENV` (development|test|production), `PORT` (3001 dev, 3002 test, defaults to 3000)

## Docker Topology

```
Dockerfile stages:
  base (node:22-alpine) → install deps
  build (from base)    → copy src, no devDeps
  runtime (from base)  → copy build, npm start

Compose services:
  api-dev:    build target=runtime, ports 3001:3000, APP_ENV=development
  api-test:   build target=runtime, ports 3002:3000, APP_ENV=test
  nginx:      (Phase 3) image nginx:alpine, ports 80:80, depends_on api-dev
```

Port mapping: `HOST:3001 → container:3000` (dev), `HOST:3002 → container:3000` (test). Nginx Phase 3 adds `80:80`.

## Git Branching Model

```
general-changes ──→ dev ──→ test ──→ main (manual only)
```

| Branch | Role | Merge Direction | Protection |
|---|---|---|---|
| `general-changes` | Feature integration (long-lived) | → dev (auto-squash) | None — developers push here |
| `dev` | Integration | → test (auto-squash) | Require CI pass, auto-merge via GH_TOKEN |
| `test` | Staging | — | Require CI pass, no direct push |
| `main` | Production | manual PR only | Require review, NO auto-merge path |

Automation NEVER touches main. Auto-merge uses `gh pr merge --squash --auto` with `GH_TOKEN`.

## GitHub Actions Workflow

**Trigger**: `push` to `general-changes`

**Jobs** (sequential):

```
test → build-docker → auto-merge-dev → auto-merge-test → deploy-render
```

| Job | Steps |
|---|---|
| `test` | Checkout → setup Node 22 → `npm ci` → `npm test` |
| `build-docker` | Checkout → `docker build -t ci-cd-api .` |
| `auto-merge-dev` | Create PR general-changes→dev → `gh pr merge --squash` |
| `auto-merge-test` | Create PR dev→test → `gh pr merge --squash` |
| `deploy-render` | Call deploy hooks: `RENDER_DEPLOY_HOOK_DEV`, `RENDER_DEPLOY_HOOK_TEST` |

**Secrets**: `GH_TOKEN` (PAT with repo scope), `RENDER_DEPLOY_HOOK_DEV`, `RENDER_DEPLOY_HOOK_TEST`

## Render Deployment

| Branch | Service Name | Trigger |
|---|---|---|
| `dev` | `ci-cd-dev` | Auto-deploy on push + deploy hook (fallback) |
| `test` | `ci-cd-test` | Auto-deploy on push + deploy hook (fallback) |
| `main` | `ci-cd-prod` (or `ci-cd`) | Manual deploy only (manual PR merge triggers auto-deploy) |

Free tier constraint: services spin down after 15 min inactivity. Cold starts ~30s — documented, acceptable for learning.

## Nginx Config (Phase 3)

```nginx
upstream api_backend {
    server api-dev:3000;
}

server {
    listen 80;
    location / {
        proxy_pass http://api_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    location /health {
        proxy_pass http://api_backend;
    }
}
```

Compose adds `nginx:alpine` service, port `80:80`, `depends_on: api-dev`.

## Testing Strategy

| Layer | What | Approach |
|---|---|---|
| Unit | Endpoint handlers return correct JSON | Jest + supertest, `APP_ENV` injection per test |
| Integration | Docker Compose services start and respond | `docker compose up -d` then curl endpoints |
| CI | Workflow gates merge on test pass | GitHub Actions `npm test` step blocks downstream jobs |

## Migration / Rollout

No migration required — greenfield project. Phase order is: 1 (API+Docker) → 2 (CI/CD) → 3 (Nginx).

## Open Questions

None — all technical decisions resolved during exploration.
