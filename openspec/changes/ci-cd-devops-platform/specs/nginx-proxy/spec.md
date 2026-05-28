# nginx-proxy Specification

## Purpose

(Phase 3 — optional) Nginx reverse proxy routing `/dev` and `/test` paths to their respective Express containers behind a single entry point.

## Requirements

### Requirement: Path-based Reverse Proxy

Nginx SHALL route `GET /dev/` to the dev container (port 3001) and `GET /test/` to the test container (port 3002) via `proxy_pass`.

#### Scenario: Dev route proxies correctly

- GIVEN Nginx and both containers are running
- WHEN a request is sent to `/dev/`
- THEN Nginx proxies it to `localhost:3001` and returns the response

#### Scenario: Test route proxies correctly

- GIVEN Nginx and both containers are running
- WHEN a request is sent to `/test/`
- THEN Nginx proxies it to `localhost:3002` and returns the response

### Requirement: Graceful Downstream Failure

If a target container is unreachable, Nginx SHALL return `502 Bad Gateway` immediately rather than hanging or timing out beyond the proxy timeout.

#### Scenario: Dev container down returns 502

- GIVEN the dev container is stopped
- WHEN a request is sent to `/dev/`
- THEN Nginx returns `502 Bad Gateway`

### Requirement: Nginx in Docker Compose

Nginx SHALL be added as a service in `docker-compose.yml` and depend on both the dev and test containers.

#### Scenario: Nginx starts after API containers

- GIVEN the Docker Compose configuration
- WHEN `docker compose up` is executed
- THEN Nginx starts only after both dev and test containers are healthy