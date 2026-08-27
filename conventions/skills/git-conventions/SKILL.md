---
name: git-conventions
description: Personal git commit message conventions — Conventional Commits format (feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert), optional scope, imperative mood, no trailing period, and breaking change markers. ALWAYS use when writing or reviewing a git commit message, in any project — not just when explicitly asked about commit conventions.
---

# Git Conventions

These are personal conventions for git commit messages, applied in any project. Apply them by default when writing a commit — no need to be asked explicitly.

## 1. Format

```
<type>(<scope>)!: <description>
```

`(<scope>)` and `!` are optional — see rules 3 and 6 below.

## 2. Types (Conventional Commits)

- **feat** — a new feature for the user
- **fix** — a bug fix
- **docs** — documentation only changes
- **style** — changes that don't affect the meaning of the code itself (formatting, whitespace, missing semicolons) — not to be confused with the `code-style` skill, which governs how code is written in the first place
- **refactor** — a code change that neither fixes a bug nor adds a feature
- **perf** — a code change that improves performance
- **test** — adding or correcting tests
- **build** — changes to the build system or external dependencies
- **ci** — changes to CI configuration files and scripts
- **chore** — routine tasks that don't fit any other type (maintenance, tooling, config)
- **revert** — reverts a previous commit

## 3. Scope is optional

Add a scope in parentheses right after the type when the commit is clearly localized to one module or area. Skip it when the change spans multiple areas or the whole project.

```
feat(auth): add password reset flow
fix(api): correct pagination offset

chore: update dependencies
```

## 4. Imperative mood

Write the description as a command, as if finishing the sentence "if applied, this commit will...".

```
// Good
fix: correct null check in login handler

// Bad — past tense / third person
fix: fixed null check in login handler
fix: corrects null check in login handler
```

## 5. No period at the end of the header

```
// Good
feat: add dark mode toggle

// Bad
feat: add dark mode toggle.
```

## 6. Breaking changes

Mark a breaking change with `!` right after the type (and scope, if present), and explain the impact in a `BREAKING CHANGE:` footer.

```
feat(api)!: remove deprecated /v1/users endpoint

BREAKING CHANGE: /v1/users is removed; use /v2/users instead.
```

## 7. Language follows the project

The description's language follows whatever the project/team predominantly uses — same logic the `naming-conventions` skill applies to UI text. Code identifiers stay in English regardless, but a commit message is communication about the project, so match its dominant language instead of forcing one by default.
