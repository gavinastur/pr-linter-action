# PR Linter Action

[![PR Lint Tests](https://github.com/gavinastur/pr-linter-action/actions/workflows/pr-lint-tests.yml/badge.svg)](https://github.com/gavinastur/pr-linter-action/actions/workflows/pr-lint-tests.yml)
[![Release](https://github.com/gavinastur/pr-linter-action/actions/workflows/release.yml/badge.svg)](https://github.com/gavinastur/pr-linter-action/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Lint pull request titles against the [Conventional Commits](https://www.conventionalcommits.org/) spec.

If you squash merge, the PR title becomes the commit message on your main branch. Checking it on the PR keeps that history consistent and lets tools like semantic-release work out versions and release notes from it.

## Usage

```yaml
name: PR title

on:
  pull_request:
    types: [opened, edited, synchronize, reopened]

permissions:
  contents: read

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - name: Lint PR title
        uses: gavinastur/pr-linter-action@v2
```

- `edited` re-runs the check when the title changes.
- `synchronize` re-runs it on new commits. Without it, a required check is missing on the new head commit and the PR stays blocked.
- No `actions/checkout` step is needed: the action only reads the title from the event payload.
- It runs on GitHub's built-in Node.js 24 runtime and does not change the Node version for the rest of your job.

## Inputs

| Input         | Default | Description                                                                                                                                                                                    |
| ------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jira-prefix` | `JIRA-` | Scope prefix that must match case exactly when used: `feat(JIRA-123): ...` passes, `feat(jira-123): ...` fails. Scopes without the prefix are not affected. Set to `''` to turn this rule off. |

```yaml
- uses: gavinastur/pr-linter-action@v2
  with:
    jira-prefix: PROJ- # or '' to turn the rule off
```

## What it checks

The rules from [`@commitlint/config-conventional`](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional) that apply to a single line, plus the scope prefix rule:

- **Format:** `type(optional scope): subject`, at most 100 characters, with no leading or trailing whitespace.
- **Type:** one of `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`, in lower case.
- **Subject:** not empty, not in sentence case, start case, PascalCase or UPPER CASE, and no trailing full stop.
- **Scope prefix:** see `jira-prefix` above.

Unlike commitlint's defaults for commits, titles such as `Merge branch ...`, `Revert "..."` or `fixup! ...` are not skipped: they fail like any other title without a type.

| Title                                      | Result                   |
| ------------------------------------------ | ------------------------ |
| `feat: add dark mode`                      | ✅                       |
| `fix(JIRA-123): handle empty input`        | ✅                       |
| `chore(deps): update dependency foo to v2` | ✅                       |
| `feat!: drop Node 20 support`              | ✅ breaking change       |
| `Add dark mode`                            | ❌ missing type          |
| `bug: handle empty input`                  | ❌ unknown type          |
| `fix: Handle empty input`                  | ❌ sentence-case subject |
| `fix(jira-123): handle empty input`        | ❌ scope prefix case     |

Only the PR title is checked, not the description or the individual commits.

## Notes for maintainers

Releases are automated by `.github/workflows/release.yml` using semantic-release.
The action runs from a bundled `dist/index.mjs` (built with `npm run build`). `dist/` is not committed on pull requests: the release workflow builds it and `@semantic-release/git` commits it in the release commit, which is what the `vX.Y.Z` tag points to. This keeps Renovate PRs free of generated code.
To check the bundle locally, run `npm run build && npm run test:dist`. This runs `dist/index.mjs` from an empty directory against sample pull request events, and also runs in CI on pull requests and before every release.
The workflow is triggered manually via `workflow_dispatch`.
Conventional commit messages determine the next semantic version and generate release notes.
Each release creates an immutable `vX.Y.Z` tag and updates the moving major tag (`vX`).
Release notes are published on the [Releases](https://github.com/gavinastur/pr-linter-action/releases) page; there is no `CHANGELOG.md`.

## Manual release

To trigger a release manually:

1. Go to **Actions → Release** in the GitHub repository.
2. Click **Run workflow**.
3. Select the `main` branch.
4. Set `dry-run`:
   - `false` _(default)_ — publishes a real release, creates `vX.Y.Z` tag, and advances the `vX` tag.
   - `true` — runs semantic-release in dry-run mode; no release or tag is created.
5. Click **Run workflow**.

> **Tip:** Run with `dry-run: true` first to confirm the next version number before committing to a real release.
