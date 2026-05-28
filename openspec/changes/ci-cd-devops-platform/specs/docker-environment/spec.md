# docker-environment Specification

## Purpose

Multi-stage Docker build and Compose configuration providing isolated dev (port 3001) and test (port 3002) environments.

## Requirements

### Requirement: Multi-stage Dockerfile

The system SHALL provide a Dockerfile with `dev` and `prod` stages. The base image MUST be `node:22-alpine`. The prod stage MUST run as a non-root user.

#### Scenario: Dev stage with hot-reload

- GIVEN the Dockerfile exists
- WHEN `docker build --target dev .` is executed
- THEN the dev image starts with hot-reload enabled on port 3001

#### Scenario: Prod stage non-root

- GIVEN the prod stage is built
- WHEN the container runs
- THEN the Node process runs as a non-root user

### Requirement: Docker Compose Dev Service

The system SHALL provide `docker-compose.yml` with a `dev` service exposing port 3001 and mounting the source directory as a volume.

#### Scenario: Dev environment starts with volume mount

- GIVEN `docker-compose.yml` exists
- WHEN `docker compose up` is executed
- THEN the API is accessible at `localhost:3001`
- AND source code changes trigger automatic reload

### Requirement: Docker Compose Test Override

The system SHALL provide `docker-compose.test.yml` that overrides the dev service to use port 3002 and runs Jest tests.

#### Scenario: Test environment executes tests

- GIVEN both compose files exist
- WHEN `docker compose -f docker-compose.yml -f docker-compose.test.yml up` is executed
- THEN the API runs on port 3002 and Jest test suite completes

#### Scenario: Test override port isolation

- GIVEN dev and test environments are started simultaneously
- WHEN both are running
- THEN dev serves on port 3001 and test serves on port 3002 without conflict