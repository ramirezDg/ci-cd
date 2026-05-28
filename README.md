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
