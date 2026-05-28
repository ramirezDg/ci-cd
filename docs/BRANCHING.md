# Branching Model

## Overview

ci-cd-devops-platform uses a simple **promotion-based branching model** with four branches:

```
general-changes ──→ dev ──→ test ──→ main (manual only)
```

| Branch | Purpose | Auto-merge Target | Protection |
|--------|---------|-------------------|------------|
| `general-changes` | Feature integration — all developers push here | → dev (auto), → test (auto) | None |
| `dev` | Integration environment | — | Auto-merged via CI/CD |
| `test` | Staging environment | — | Auto-merged via CI/CD |
| `main` | Production | — | **Manual PR only** — requires human review |

---

## Flow Details

### Auto-promotion (CI/CD Pipeline)

Every push to `general-changes` triggers the CI/CD pipeline:

1. **general-changes → dev** — automatically squashed and merged after CI passes
2. **general-changes → test** — automatically squashed and merged after CI passes

Both promotions happen sequentially via `gh pr merge --squash` using the `GH_TOKEN` secret.

### Manual Promotion (test → main)

To release to production:

1. Run the **"PR to Main"** workflow (`.github/workflows/pr-to-main.yml`) manually via GitHub Actions
2. This opens a pull request from `test` to `main`
3. A **human reviewer** must approve the PR
4. Merge is performed manually through the GitHub UI

This is the **only** path to `main`. Automated pipelines NEVER touch `main`.

---

## Why This Model?

| Decision | Rationale |
|----------|-----------|
| **No auto-merge to main** | Production releases must be intentional and reviewed |
| **Squash merges** | Keeps history linear and clean — one commit per promotion |
| **Two auto targets (dev + test)** | Both environments get early validation before manual production release |
| **general-changes as integration hub** | Single source of truth for feature work before promotion |

---

## CI/CD Pipeline Summary

```
push to general-changes
  └─ test ── build ── promote (dev) ── promote (test) ── deploy (dev + test)
```

- **test**: npm ci + npm test (Node 22)
- **build**: docker build
- **promote**: gh pr merge --squash to dev then test
- **deploy**: curl Render deploy hooks

Never auto-merges to `main`.
