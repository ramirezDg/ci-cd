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
push → test (Node 22 + pnpm test)
     → build (docker build)
     → promote (squash-merge general-changes → dev, then → test)
     → deploy (curl Render deploy hooks)
```

- **test**: `pnpm install --frozen-lockfile` + `pnpm test` with Node 22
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

You write code once. Everything else — testing, building, deploying — happens automatically. Here's the full journey of a code change:

```
You write code
      │
      ▼
git push origin general-changes
      │
      ▼
GitHub Actions wakes up
      ├── runs your tests
      ├── builds Docker image
      ├── merges to dev branch   ──→ Render redeploys dev
      └── merges to test branch  ──→ Render redeploys test

main is NEVER touched automatically
      │
      ▼ (when YOU decide it's ready)
Manual PR: test → main
      │
      ▼
Render redeploys production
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

**This project's main workflow** (`.github/workflows/ci.yml`) runs on every push to `general-changes`:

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
