# Render Setup Guide

This guide walks through configuring three Render services for the CI/CD platform and connecting them to GitHub Actions.

> **Free Tier Note**: Render's free tier includes 750 hours/month per team. Three services running 24/7 consume ~2,160 hours/month. **You must pause idle services** or upgrade to avoid overages.

---

## Step 1: Create Three Render Services

Each Render service corresponds to a branch and environment.

### Dev Service

| Setting | Value |
|---------|-------|
| Name | `ci-cd-dev` |
| Branch | `dev` |
| Runtime | Node |
| Build Command | `npm ci` |
| Start Command | `node src/server.js` |
| Plan | Free |
| Auto-Deploy | Yes |

### Test Service

| Setting | Value |
|---------|-------|
| Name | `ci-cd-test` |
| Branch | `test` |
| Runtime | Node |
| Build Command | `npm ci` |
| Start Command | `node src/server.js` |
| Plan | Free |
| Auto-Deploy | Yes |

### Prod Service

| Setting | Value |
|---------|-------|
| Name | `ci-cd-prod` |
| Branch | `main` |
| Runtime | Node |
| Build Command | `npm ci` |
| Start Command | `node src/server.js` |
| Plan | Free |
| Auto-Deploy | Yes |

---

## Step 2: Get Deploy Hook URLs

Each Render service has a deploy hook that triggers a deployment via HTTP POST.

1. Go to **Render Dashboard** → your service → **Settings**
2. Scroll to **Deploy Hooks** section
3. Click **Generate Deploy Hook**
4. Copy the generated URL (it looks like `https://api.render.com/deploy/srv-xxx?key=yyy`)
5. Repeat for each of the three services

---

## Step 3: Create a GitHub Personal Access Token

The CI/CD pipeline uses `GH_TOKEN` to perform auto-merges via the `gh` CLI.

1. Go to **GitHub Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens**
2. Click **Generate new token**
3. Set:
   - **Name**: `ci-cd-auto-merge`
   - **Repository access**: Only select this repository
   - **Permissions** → **Contents**: Read and write
   - **Pull requests**: Read and write
4. Copy the token immediately — you won't see it again

---

## Step 4: Add GitHub Secrets

Add the following secrets to your GitHub repository.

1. Go to **GitHub repository** → **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret** for each value:

| Secret Name | Value |
|-------------|-------|
| `GH_TOKEN` | The personal access token from Step 3 |
| `RENDER_DEPLOY_HOOK_DEV` | Deploy hook URL for `ci-cd-dev` |
| `RENDER_DEPLOY_HOOK_TEST` | Deploy hook URL for `ci-cd-test` |

The `RENDER_DEPLOY_HOOK_PROD` secret is ⚠️ **optional** — production deploys should typically be triggered manually by merging to `main`, which triggers Render's auto-deploy on the prod service.

---

## Step 5: Verify

After setup:

1. Push a change to `general-changes`
2. The CI/CD pipeline should run: test → build → promote → deploy
3. Promote job merges to `dev` and `test` (squash)
4. Render auto-deploys `dev` and `test` services
5. To verify: open a browser to your Render service URLs

---

## Free Tier Management Tips

- **Cold starts**: Free tier services spin down after 15 minutes of inactivity. First request after idle takes ~30 seconds.
- **Pause unused services**: If you're not actively working on a branch, pause its Render service in the dashboard.
- **Monitor hours**: Render dashboard shows monthly usage. The 750-hour limit is per team, not per service.

For production use, upgrade to Render's starter or professional plan.
