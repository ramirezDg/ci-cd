# CI/CD DevOps Platform

A learning platform for CI/CD concepts — Node.js Express API with Docker, GitHub Actions, and deployment automation.

## Phase 1: Node API + Docker

### Prerequisites

- Node.js 22+ (or 18+ for local dev)
- Docker Desktop (with Docker Compose v2)

### Local Setup

```bash
# Install dependencies
pnpm install

# Run tests
pnpm test

# Start locally (no Docker)
pnpm start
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

Each branch maps to a real deployment environment:

```
/var/www/html/dev   ←→  branch: dev
/var/www/html/test  ←→  branch: test
/var/www/html/prod  ←→  branch: main
```

**Two ways to deploy:**

```
# 1. Change for ALL environments
feature/* → PR → general-changes → CI → auto-merge → dev + test + main

# 2. Change for ONE environment only
PR → dev    → CI → merge → deploys ONLY to dev
PR → test   → CI → merge → deploys ONLY to test
PR → main   → CI → merge → deploys ONLY to prod
```

Nothing deploys without CI green + PR approved.

### Workflow Files

| File | Trigger | Purpose |
|------|---------|---------|
| `ci-validate.yml` | PR opened to any branch | Quality gate — tests + build. Blocks merge if it fails. |
| `deploy-from-general.yml` | Push to `general-changes` | Propagates to dev + test + main. Deploys all 3. |
| `deploy-env.yml` | Push to `dev`, `test`, or `main` | Deploys only to the matching environment. |

### Required Secrets

Configure in: **GitHub → Settings → Secrets and variables → Actions**

| Secret | Purpose |
|--------|---------|
| `GH_TOKEN` | GitHub PAT with `repo` scope — opens and merges PRs |
| `RENDER_DEPLOY_HOOK_DEV` | Render deploy hook for dev service |
| `RENDER_DEPLOY_HOOK_TEST` | Render deploy hook for test service |
| `RENDER_DEPLOY_HOOK_PROD` | Render deploy hook for production service |

### Documentation

- [Branching Model](docs/BRANCHING.md) — full branching strategy and rules
- [Render Setup](docs/RENDER_SETUP.md) — step-by-step Render configuration guide

## Phase 3: Nginx Reverse Proxy (optional)

Start all services including the proxy:

```bash
docker compose --profile proxy up -d
```

| URL | Routes to |
|-----|-----------|
| `http://localhost/dev/` | dev container (port 3001) |
| `http://localhost/test/` | test container (port 3002) |

See [Nginx docs](docs/NGINX.md) for full details.

---

## How It All Works — Full Workflow Explanation

This section explains every piece of this project from scratch. Read this if you're new to Docker, Git Flow, or CI/CD.

### The Big Picture

Each branch is an environment — exactly like a real server:

```
/var/www/html/dev   ←→  branch dev   ←→  Render service app-dev
/var/www/html/test  ←→  branch test  ←→  Render service app-test
/var/www/html/prod  ←→  branch main  ←→  Render service app-prod
```

**Path 1 — change for all environments:**
```
You write code on feature/*
       ↓  open PR → general-changes
GitHub Actions validates (tests + docker build)
       ↓  PR approved → merge
GitHub Actions auto-promotes to dev + test + main
       ↓
Render rebuilds all 3 environments automatically
```

**Path 2 — change for one environment only:**
```
You open PR directly to dev / test / main
       ↓
GitHub Actions validates (tests + docker build)
       ↓  PR approved → merge
Render rebuilds ONLY that environment
```

---

### Part 1: Docker — Why Containers?

Without Docker, your app runs differently on every machine. "It works on my computer" is a real problem. Docker solves it by packaging your app AND its environment together.

**A container** is like a lightweight box that contains:
- your Node.js code
- the exact Node version
- all dependencies
- the OS libraries it needs

It runs identically on your laptop, a teammate's machine, and a cloud server.

**This project has two containers running simultaneously:**

```
localhost:3001  →  container "dev"   (APP_ENV=dev)
localhost:3002  →  container "test"  (APP_ENV=test)
```

Each container gets the same code but a different environment variable (`APP_ENV`), so the API responds with its own identity:

```json
// localhost:3001
{ "env": "dev", "message": "CI/CD funcionando" }

// localhost:3002
{ "env": "test", "message": "CI/CD funcionando" }
```

**The Dockerfile** defines how to build the image:

```
node:22-alpine          ← tiny Linux with Node 22 installed
COPY package.json       ← copy dependency list
pnpm install            ← install dependencies
COPY . .                ← copy your source code
CMD node src/server.js  ← start the server
```

**Docker Compose** (`docker-compose.yml`) defines how to run multiple containers together. Instead of running `docker run ...` with 10 flags, you write a config file and run:

```bash
docker compose up
```

---

### Part 2: Git Flow — Why Multiple Branches?

In a real team you never work directly on `main`. If you push a bug directly to production, it breaks immediately for all users.

**This project uses 4 branches, each with a specific role:**

| Branch | Role | Who writes here |
|--------|------|-----------------|
| `general-changes` | Where you push your daily work | You |
| `dev` | Integration environment — always auto-updated | GitHub Actions |
| `test` | Staging environment — always auto-updated | GitHub Actions |
| `main` | Production — stable, trusted | Humans only (via PR) |

**The rule:** you ONLY push to `general-changes`. Automation takes care of the rest.

```
Your push
    ↓
general-changes
    ↓ (automatic)
dev ──────── deployed to dev URL
    ↓ (automatic)
test ─────── deployed to test URL
    ↓ (manual PR only)
main ─────── deployed to production URL
```

This way `main` is always clean and deployable. If something breaks in `dev` or `test`, production is safe.

---

### Part 3: GitHub Actions — What Is CI/CD?

**CI (Continuous Integration)** = every time you push code, an automated system validates it:
- runs tests
- builds Docker
- reports pass or fail

**CD (Continuous Deployment)** = if CI passes, the system deploys automatically.

**GitHub Actions** is GitHub's built-in automation engine. You define workflows in YAML files inside `.github/workflows/`. GitHub runs them on its servers for free.

**This project has 3 workflow files:**

**`ci-validate.yml`** — runs on every PR, blocks merge if it fails:
```
PR opened → test (pnpm install + pnpm test) → build (docker build)
```

**`deploy-from-general.yml`** — runs on push to `general-changes`, propagates everywhere:
```
push → test → build → promote dev + test + main → deploy all 3
```

**`deploy-env.yml`** — runs on push to `dev`, `test`, or `main`, deploys only that one:
```
push to dev  → test → build → deploy ONLY dev
push to test → test → build → deploy ONLY test
push to main → test → build → deploy ONLY prod
```

```
Job 1: test
  - checkout code
  - install Node 22
  - pnpm install --frozen-lockfile
  - pnpm test
        │
        │ (only if tests pass)
        ▼
Job 2: build
  - docker build -t ci-cd-api .
        │
        │ (only if build passes)
        ▼
Job 3: promote
  - create PR: general-changes → dev
  - squash-merge it automatically
  - create PR: general-changes → test
  - squash-merge it automatically
        │
        │ (only if promote passes)
        ▼
Job 4: deploy
  - curl (HTTP POST) to Render dev hook   → triggers rebuild of dev service
  - curl (HTTP POST) to Render test hook  → triggers rebuild of test service
```

Each job only runs if the previous one passed. A failing test stops the entire pipeline — nothing gets deployed.

**Secrets** are sensitive values (API keys, tokens) that you store in GitHub's vault, never in code:

```yaml
# WRONG — never do this
run: curl https://api.render.com/deploy/abc123

# RIGHT — use a secret
run: curl ${{ secrets.RENDER_DEPLOY_HOOK_DEV }}
```

---

### Part 4: Render — Free Cloud Hosting

**Render** is a cloud platform that connects to your GitHub repo. When it detects a push to a specific branch, it automatically:
1. clones your repo
2. runs `docker build`
3. starts your container
4. gives it a public HTTPS URL

**This project creates 3 Render services:**

| Service | Watches branch | URL |
|---------|---------------|-----|
| app-dev | `dev` | `dev-app.onrender.com` |
| app-test | `test` | `test-app.onrender.com` |
| app-prod | `main` | `prod-app.onrender.com` |

But instead of letting Render watch branches directly, this project triggers Render via **deploy hooks** — secret URLs that you POST to and Render rebuilds. This gives GitHub Actions full control over when deploys happen.

**Free tier warning:** Render's free tier gives you 750 hours/month across all services. With 3 services running 24/7 (720h each = 2160h total), you'll exceed the limit. Solution: pause dev and test services when not actively working.

---

### Part 5: Nginx — The Optional Reverse Proxy

Without Nginx, you access environments by port:
- `localhost:3001` → dev
- `localhost:3002` → test

With Nginx, you access them by path on port 80:
- `localhost/dev/` → dev
- `localhost/test/` → test

This is how real production systems work — one entry point, many services behind it. Nginx reads the URL path and forwards (proxies) the request to the right container.

```
Browser → localhost/dev/
                │
                ▼
           Nginx (port 80)
                │
        reads: path = /dev/
                │
                ▼
        container "dev" (port 3000)
                │
                ▼
        response back to browser
```

It's optional here because for learning purposes the direct ports work fine. Nginx becomes essential when you have many services or need SSL termination.

---

### Part 6: The Complete Flow End to End

Here's exactly what happens when you push a change:

```
1. You edit src/server.js
2. git add . && git commit -m "feat: my change"
3. git push origin general-changes

4. GitHub detects the push
5. GitHub Actions starts a runner (a fresh Linux VM)

6. Job: test
   - installs Node 22
   - runs pnpm install
   - runs pnpm test
   → if any test fails: pipeline stops, you get an email, nothing deploys

7. Job: build (runs after test passes)
   - runs docker build
   → if Dockerfile has errors: pipeline stops

8. Job: promote (runs after build passes)
   - creates PR: general-changes → dev, merges it
   - creates PR: general-changes → test, merges it
   → your code is now in both branches

9. Job: deploy (runs after promote passes)
   - HTTP POST to Render dev hook
   - HTTP POST to Render test hook
   → Render rebuilds both containers with new code

10. Render (dev service):
    - clones dev branch
    - docker build
    - restarts container
    → dev-app.onrender.com serves new code

11. Render (test service):
    - same as above
    → test-app.onrender.com serves new code

12. main is untouched

13. When you're ready to release:
    - run the "PR to Main" workflow manually in GitHub Actions
    - it opens a PR from test → main
    - you review and merge it
    → Render production rebuilds
```

Total time from `git push` to live on dev/test: roughly **3–5 minutes**.

---

### Glossary

| Term | What it means |
|------|---------------|
| **Container** | Isolated box with your app + its environment. Runs identically anywhere. |
| **Image** | The blueprint for a container. Built from a Dockerfile. |
| **Docker Compose** | Tool to define and run multiple containers together. |
| **CI** | Automated validation on every push (tests, build checks). |
| **CD** | Automated deployment after CI passes. |
| **Pipeline** | The sequence of automated jobs (test → build → deploy). |
| **Branch** | An independent line of development in Git. |
| **Merge** | Combining changes from one branch into another. |
| **PR (Pull Request)** | A proposal to merge one branch into another, with review. |
| **Secret** | A sensitive value stored securely, never in code. |
| **Deploy hook** | A secret URL that triggers a deployment when you POST to it. |
| **Reverse proxy** | A server that receives requests and forwards them to the right service. |
| **Upstream** | In Nginx, the backend service a proxy forwards requests to. |
