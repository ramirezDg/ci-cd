# CI/CD DevOps Platform

A learning platform for CI/CD concepts — Node.js Express API with Docker, GitHub Actions, and deployment automation.

## Phase 1: Node API + Docker

### Prerequisites

- Node.js 22+ (or 18+ for local dev)
- Docker Desktop (with Docker Compose v2)

### Local Setup

```bash
# Install dependencies
npm install

# Run tests
npm test

# Start locally (no Docker)
npm start
```

### Docker Commands

```bash
# Build and start dev service with hot-reload (port 3001)
docker compose up dev

# Run tests in Docker (port 3002)
docker compose run --rm test

# Build production image
docker build --target production -t ci-cd-api .

# Run production container
docker run -p 3000:3000 ci-cd-api
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | App info: message, env, version |
| `/health` | GET | Health check: status, uptime |
| `/version` | GET | Version info: version, node |

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `APP_ENV` | `undefined` | Environment name (dev, test, production) |
| `VERSION` | `1.0.0` | Application version |
| `PORT` | `3000` | Server port |

## Phase 2: CI/CD Pipeline

### Branch Strategy

```
general-changes ──→ dev ──→ test ──→ main (manual only)
```

| Branch | Role | Auto-merge |
|--------|------|------------|
| `general-changes` | Feature integration | → dev (auto), → test (auto) |
| `dev` | Integration | Auto-promoted from general-changes |
| `test` | Staging | Auto-promoted from general-changes |
| `main` | Production | **Manual PR only** — never auto-merged |

### Pipeline Flow

On every push to `general-changes`:

```
push → test (Node 22 + npm test)
     → build (docker build)
     → promote (squash-merge general-changes → dev, then → test)
     → deploy (curl Render deploy hooks)
```

- **test**: `npm ci` + `npm test` with Node 22
- **build**: `docker build -t ci-cd-api .` (runs after test passes)
- **promote**: `gh pr merge --squash` to dev then to test using `GH_TOKEN`
- **deploy**: Triggers Render via deploy hooks
- **main**: NEVER auto-merged — use the "PR to Main" workflow manually

### Required Secrets

Configure these in your GitHub repository → Settings → Secrets and variables → Actions:

| Secret | Purpose |
|--------|---------|
| `GH_TOKEN` | GitHub PAT with repo scope for auto-merge |
| `RENDER_DEPLOY_HOOK_DEV` | Render deploy hook for dev service |
| `RENDER_DEPLOY_HOOK_TEST` | Render deploy hook for test service |

### Workflow Files

| File | Purpose |
|------|---------|
| `.github/workflows/ci.yml` | CI/CD pipeline (triggers on push to general-changes) |
| `.github/workflows/pr-to-main.yml` | Manual workflow to create PR test → main |

### Documentation

- [Branching Model](docs/BRANCHING.md) — full branching strategy
- [Render Setup](docs/RENDER_SETUP.md) — step-by-step Render configuration guide
