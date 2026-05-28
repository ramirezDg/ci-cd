## Exploration: ci-cd-devops-platform

### Current State
Greenfield project. No source code, no package manager, no test runner, no git repo initialized. The working directory only contains `openspec/` (SDD config) and `.atl/` (skill registry cache). Everything needs to be created from scratch.

### Affected Areas (files to create)

| File/Directory | Purpose |
|---|---|
| `src/index.js` | Express API entry point (GET /, GET /health, GET /version) |
| `package.json` | Node.js project manifest with scripts |
| `src/__tests__/` | Test files (Jest or Vitest) |
| `Dockerfile` | Container image for the API |
| `docker-compose.yml` | Multi-service orchestration (dev) |
| `docker-compose.test.yml` | Test environment override |
| `.github/workflows/ci-cd.yml` | GitHub Actions pipeline |
| `.github/dependabot.yml` | (optional) dependency updates |
| `nginx/` | (Phase 3) Nginx reverse proxy config |
| `.gitignore` | Node.js + Docker ignores |
| `.env.example` | Environment variable template |
| `README.md` | Project documentation |

### Key Architectural Decisions

#### 1. Branching Model: Modified Git Flow

```
general-changes  →  dev  →  test  →  main (manual)
     (feature)       (int)  (staging) (prod)
```

- **general-changes**: long-lived feature/integration branch (equivalent to `develop` in classic Git Flow)
- **dev**: integration branch, auto-merged from general-changes after CI passes
- **test**: staging branch, auto-merged from dev after CI passes
- **main**: production, NEVER auto-merged — requires manual PR + review

**Decision**: Use GitHub Actions `pull_request` + `push` events with `gh pr merge` CLI for auto-merge to dev/test. Main requires manual approval.

#### 2. Docker Strategy

| Approach | Pros | Cons | Complexity |
|---|---|---|---|
| **Single Dockerfile + compose overrides** | One image, env vars per stage, DRY | Slightly more compose config | Low |
| **Multi-stage Dockerfile** | Smaller production image, build deps isolated | More complex Dockerfile | Medium |
| **Separate Dockerfiles per env** | Clear separation | Duplication, maintenance burden | High |

**Recommendation**: Single Dockerfile with multi-stage build + compose overrides for env-specific config. This gives production optimization without duplication.

#### 3. CI/CD Pipeline Design

| Step | Trigger | Action |
|---|---|---|
| Test | push to general-changes | Run `npm test` |
| Build Docker | push to general-changes | `docker build` |
| Auto-merge → dev | tests pass | `gh pr merge --squash` |
| Auto-merge → test | dev merge succeeds | `gh pr merge --squash` |
| Deploy to Render | push to dev/test/main | Render auto-deploys per branch |

**Auto-merge mechanism**: GitHub Actions uses `GH_TOKEN` to create PRs from general-changes → dev and dev → test, then merges them automatically. This requires a PAT with repo scope.

#### 4. Render Deployment Strategy

| Branch | Render Service | URL Pattern |
|---|---|---|
| dev | ci-cd-dev | `ci-cd-dev.onrender.com` |
| test | ci-cd-test | `ci-cd-test.onrender.com` |
| main | ci-cd-prod | `ci-cd.onrender.com` |

**Free tier constraints**:
- Services spin down after 15 min inactivity (cold starts ~30s)
- 750 hours/month total (enough for 3 services if not all running simultaneously)
- No custom domains on free tier
- PostgreSQL free tier: 90-day expiry, 1GB storage

**Risk**: 3 services on free tier may exceed 750h if all run continuously. Mitigation: only deploy dev/test on demand, or accept cold starts.

#### 5. Testing Framework

| Framework | Pros | Cons |
|---|---|---|
| **Jest** | Industry standard, great ecosystem, snapshot testing | Slower startup, heavier |
| **Vitest** | Fast, native ESM, Vite ecosystem | Newer, smaller ecosystem |
| **Node:test (built-in)** | Zero dependencies, native | Limited assertions, no mocking helpers |

**Recommendation**: Jest for this project. It's the most widely known, has excellent docs for learners, and the performance difference is irrelevant for a mini API.

### Approaches for Implementation

#### Approach A: Phased Delivery (Recommended)

**Phase 1: Foundation (API + Docker)**
- Express API with 3 endpoints
- Jest tests (basic coverage)
- Dockerfile + docker-compose.yml
- Git repo initialization + branch structure
- **Done when**: `docker compose up` runs, API responds on all 3 endpoints, tests pass

**Phase 2: CI/CD Pipeline**
- GitHub Actions workflow
- Auto-merge logic (general-changes → dev → test)
- Render deployment config
- **Done when**: push to general-changes triggers full pipeline, dev/test deploy automatically

**Phase 3: Nginx Reverse Proxy (Optional)**
- Nginx container in docker-compose
- Routing rules for API
- Load balancing config (educational)
- **Done when**: requests route through Nginx to API

#### Approach B: All-at-once

- Create everything in one change
- **Pros**: single PR, complete picture
- **Cons**: 400+ line PR, hard to review, high risk of merge conflicts, overwhelming for learners
- **Effort**: High

### Recommendation

**Approach A (Phased Delivery)** is the clear winner. Reasons:
1. Each phase is independently verifiable
2. Keeps PRs under 400-line review budget
3. Learners can understand each layer before adding the next
4. If Phase 1 has issues, Phases 2-3 aren't blocked

### Risks

1. **Auto-merge conflicts**: If general-changes and dev diverge, auto-merge fails. Mitigation: always rebase general-changes before push, or use `--rebase` merge strategy.
2. **Render free tier limits**: 3 services may exceed 750h/month. Mitigation: document this constraint, suggest users pause dev/test when not learning.
3. **Secrets management**: GitHub PAT for auto-merge must be stored as secret. Never commit tokens. Use `${{ secrets.GH_TOKEN }}` in workflows.
4. **Docker layer caching**: First build is slow. Mitigation: use `.dockerignore`, order Dockerfile instructions for cache efficiency.
5. **Cold starts on Render**: Free tier spins down after 15 min. Health checks will wake it but add latency. Acceptable for learning platform.
6. **No git repo yet**: Need to initialize git, create branches, and set up remote before any CI/CD works. This is a Phase 1 prerequisite.

### Ready for Proposal

**Yes.** The exploration is complete. The orchestrator should tell the user:

> "I've explored the architecture for the DevOps learning platform. The recommended approach is **phased delivery** in 3 phases: (1) API + Docker foundation, (2) GitHub Actions CI/CD with auto-merge, (3) optional Nginx reverse proxy. Key decisions: Jest for testing, multi-stage Dockerfile, modified Git Flow with auto-merge to dev/test only. Main risks are Render free tier limits and auto-merge conflict handling. Ready to move to proposal phase."
