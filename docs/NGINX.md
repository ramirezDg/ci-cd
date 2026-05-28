# NGINX Reverse Proxy

## What It Does

The NGINX service acts as a **reverse proxy** sitting in front of the `dev` and `test` Express containers. It provides a single entry point on port `80` and routes traffic based on the URL path:

| Path | Upstream | Target Container |
|------|----------|-----------------|
| `/dev/` | `dev_app` | Dev service (`dev:3000`) |
| `/test/` | `test_app` | Test service (`test:3000`) |

Path prefix stripping: `/dev/health` becomes `/health` when proxied to the dev container. The Express apps don't need to know about the prefix.

The proxy also forwards standard headers so the backend receives the real client information:

- `X-Real-IP` — the original client IP
- `X-Forwarded-For` — chain of proxy IPs
- `Host` — the original `Host` header
- `X-Forwarded-Proto` — `http` or `https`

## How to Start

The NGINX service uses a Docker Compose **profile** called `proxy`. This means it does **not** start with a normal `docker compose up` — you must explicitly enable it:

```bash
# Start dev/test + nginx together
docker compose --profile proxy up -d

# Or add it to an already-running stack
docker compose --profile proxy up -d nginx
```

Starting only the dev/test services (no nginx) — unchanged, still works:

```bash
docker compose up -d
```

## How to Test

After starting with `docker compose --profile proxy up -d`, open a terminal and try:

```bash
# Route to the dev container
curl localhost/dev/

# Expected output:
# {"message":"Hello from dev","env":"dev","version":"1.0.0"}

# Route to the test container
curl localhost/test/

# Expected output:
# {"message":"Hello from test","env":"test","version":"1.0.0"}

# Health check through nginx
curl localhost/dev/health
# {"status":"ok","uptime":123.45}
```

## Why This Is Optional

NGINX is included **for learning purposes** — to demonstrate path-based reverse proxying in a Docker Compose environment. In a real-world setup you might use a reverse proxy for:

- **Multiple applications** behind a single domain
- **TLS termination** (SSL/TLS at the proxy instead of each app)
- **Rate limiting** and access control at the edge
- **Canary deployments** by routing a percentage of traffic

For this learning platform, the `dev` and `test` containers are already directly accessible on their own ports (`3001`, `3002`). NGINX simply shows how to consolidate them behind one port.

## Verification (502 Scenario)

To test graceful failure, stop one container and confirm NGINX returns `502 Bad Gateway`:

```bash
docker stop ci-cd-dev-1
curl localhost/dev/
# Expected: 502 Bad Gateway (text/html or JSON depending on error_page config)
docker start ci-cd-dev-1  # restore
```
