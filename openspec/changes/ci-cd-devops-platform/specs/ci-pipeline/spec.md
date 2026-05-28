# ci-pipeline Specification

## Purpose

GitHub Actions workflow triggered on pushes to `general-changes`, executing install → lint → test → docker build in sequence.

## Requirements

### Requirement: Pipeline Trigger

The CI pipeline SHALL trigger on every push to the `general-changes` branch. Pushes to other branches MUST NOT trigger this workflow.

#### Scenario: Push to general-changes triggers pipeline

- GIVEN the workflow is configured
- WHEN a commit is pushed to `general-changes`
- THEN the GitHub Actions workflow starts

#### Scenario: Push to other branches ignored

- GIVEN a branch other than `general-changes`
- WHEN a commit is pushed
- THEN this workflow does not trigger

### Requirement: Ordered Pipeline Stages

The pipeline SHALL execute stages in order: install → lint → test → docker build. Any stage failure MUST stop the pipeline; no subsequent stage SHALL run.

#### Scenario: All stages pass

- GIVEN the codebase passes lint and tests
- WHEN the pipeline runs
- THEN all four stages complete successfully

#### Scenario: Lint failure stops pipeline

- GIVEN the code has a lint error
- WHEN the pipeline runs
- THEN the lint stage fails and test + docker build are skipped

#### Scenario: Test failure stops pipeline

- GIVEN the code passes lint but has a failing test
- WHEN the pipeline runs
- THEN the test stage fails and docker build is skipped

### Requirement: Docker Build Verification

The final pipeline stage SHALL build the Docker image from the Dockerfile. The build MUST succeed without errors for the pipeline to pass.

#### Scenario: Docker build succeeds after passing tests

- GIVEN install, lint, and test stages passed
- WHEN the docker build stage runs
- THEN the image builds successfully without errors