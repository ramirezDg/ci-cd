# Branching Model

## Overview

ci-cd-devops-platform uses an **environment-based branching model** — each branch maps directly to a deployment environment, like a real server setup.

```
/var/www/html/dev   ←→  branch: dev
/var/www/html/test  ←→  branch: test
/var/www/html/prod  ←→  branch: main
```

---

## Branches and Their Roles

| Branch | Environment | Who deploys here | Trigger |
|--------|------------|-----------------|---------|
| `general-changes` | — (integration hub) | All developers | PR review required |
| `dev` | Development | general-changes (auto) or direct PR | Push after CI passes |
| `test` | QA / Staging | general-changes (auto) or direct PR | Push after CI passes |
| `main` | Production | general-changes (auto) or direct PR | Push after CI passes |

---

## Two Ways to Get Code Into an Environment

### 1. General changes — propagate to ALL environments

Use this when a change should go to every environment simultaneously
(new feature, dependency update, config change that affects all):

```
feature/my-change
      ↓  PR → review → merge
general-changes
      ↓  CI validates (tests + docker build)
      ↓  auto-merge with PR
  dev + test + main   ←── all 3 environments get the change
```

**No manual step needed after the PR to `general-changes` is approved.**

### 2. Environment-specific change — only ONE environment

Use this when a change only applies to one environment
(hotfix on dev, config tweak on test, production patch):

```
PR → dev     → CI validates → merge → deploy ONLY to dev
PR → test    → CI validates → merge → deploy ONLY to test
PR → main    → CI validates → merge → deploy ONLY to prod
```

---

## Workflow Files

| File | Trigger | Purpose |
|------|---------|---------|
| `ci-validate.yml` | PR opened to any branch | Quality gate — tests + docker build. Must pass before merge. |
| `deploy-from-general.yml` | Push to `general-changes` | Propagates to dev + test + main. Triggers all 3 Render services. |
| `deploy-env.yml` | Push to `dev`, `test`, or `main` | Deploys only to the matching environment. |

---

## Required GitHub Secrets

Configure in: **GitHub → Settings → Secrets and variables → Actions**

| Secret | Purpose |
|--------|---------|
| `GH_TOKEN` | GitHub PAT with `repo` scope — allows Actions to open and merge PRs |
| `RENDER_DEPLOY_HOOK_DEV` | Render deploy hook URL for the dev service |
| `RENDER_DEPLOY_HOOK_TEST` | Render deploy hook URL for the test service |
| `RENDER_DEPLOY_HOOK_PROD` | Render deploy hook URL for the production service |

---

## Branch Protection Rules (recommended)

Set these in GitHub → Settings → Branches for each protected branch:

- **Require PR before merging** — no direct pushes
- **Require status checks** — `CI Validate / Run Tests` and `CI Validate / Build Docker Image` must pass
- **Require approvals** — at least 1 reviewer for `main`

---

## Why This Model?

| Decision | Rationale |
|----------|-----------|
| **Each branch = one environment** | Mirrors real server structure — clear, predictable, no guessing |
| **PR required everywhere** | Nothing deploys without CI green + human review |
| **general-changes as broadcast hub** | One place for cross-cutting changes — push once, reach all environments |
| **Environment-specific branches** | Hotfixes and env-only config don't need to go through all environments |
| **Squash merges** | Keeps history linear — one commit per promotion |
