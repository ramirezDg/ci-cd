# branch-promotion Specification

## Purpose

Automated branch promotion using `gh` CLI to squash-merge `general-changes` into `dev` and `test` branches after CI passes. The `main` branch is NEVER auto-merged.

## Requirements

### Requirement: Auto-merge to Dev and Test

After CI passes, the system SHALL create PRs from `general-changes` to `dev` and `test` and squash-merge them using `gh pr merge`.

#### Scenario: Successful auto-merge

- GIVEN CI pipeline completed successfully on `general-changes`
- WHEN the promotion step runs
- THEN squash merges are created on both `dev` and `test` branches

#### Scenario: Merge conflict blocks promotion

- GIVEN `general-changes` has diverged from `dev` or `test`
- WHEN auto-merge is attempted
- THEN the promotion step fails and no partial merge occurs on the conflicting branch

### Requirement: Main Branch Protection

The system MUST NOT create or merge any PR targeting `main`. Promotion to `main` SHALL only happen via manual human-created PR.

#### Scenario: No auto-merge path to main

- GIVEN the branch promotion workflow is active and CI passes
- WHEN the workflow completes
- THEN no PR is created or merged targeting `main`

#### Scenario: Manual PR to main still works

- GIVEN a developer creates a manual PR from `test` to `main`
- WHEN the PR is approved and merged
- THEN the merge succeeds through normal GitHub review flow

### Requirement: GH_TOKEN Secret Usage

The workflow SHALL use `${{ secrets.GH_TOKEN }}` for all GitHub API operations. The token MUST NOT be committed to the repository and MUST NOT appear in workflow logs.

#### Scenario: Token used securely

- GIVEN `GH_TOKEN` is stored as a repository Actions secret
- WHEN the workflow authenticates with GitHub
- THEN it references `${{ secrets.GH_TOKEN }}` and the token is masked in logs