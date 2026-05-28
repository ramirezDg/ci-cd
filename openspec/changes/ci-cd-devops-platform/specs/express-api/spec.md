# express-api Specification

## Purpose

Express API providing three JSON endpoints for environment introspection, health checks, and version disclosure.

## Requirements

### Requirement: Root Endpoint

The system SHALL respond to `GET /` with JSON containing `message` and `environment` fields. The `environment` field MUST reflect the value of `NODE_ENV`.

#### Scenario: Successful root response

- GIVEN the server is running with NODE_ENV=development
- WHEN a client requests `GET /`
- THEN the response status is 200
- AND the body contains `{ "message": "...", "environment": "development" }`

#### Scenario: Missing NODE_ENV

- GIVEN NODE_ENV is unset
- WHEN a client requests `GET /`
- THEN `environment` defaults to `"undefined"`

### Requirement: Health Check Endpoint

The system SHALL respond to `GET /health` with JSON `{ "status": "ok" }` and status 200.

#### Scenario: Healthy service responds

- GIVEN the server is running
- WHEN a client requests `GET /health`
- THEN the response is 200 with `{ "status": "ok" }`

### Requirement: Version Endpoint

The system SHALL respond to `GET /version` with JSON containing the `version` field read from `package.json`.

#### Scenario: Version returned

- GIVEN `package.json` version is `"1.0.0"`
- WHEN a client requests `GET /version`
- THEN the response is 200 with `{ "version": "1.0.0" }`

#### Scenario: Content-Type is JSON

- GIVEN the server is running
- WHEN a client requests `GET /version`
- THEN the `Content-Type` header is `application/json`