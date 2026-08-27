---
name: code-principles
description: Personal code quality principles — DRY (avoid duplication) and a comment policy (only add comments that provide context the code itself doesn't express). ALWAYS use when writing or editing any piece of code, in any project — including deciding whether to duplicate logic or add a comment.
---

# Code Principles

These are personal quality/design principles applied to any code written, in any language and project. Apply them by default — no need to be asked explicitly.

Formatting (indentation, quotes, multi-line rules, etc.) and naming are covered by the `code-style` and `naming-conventions` skills.

## 1. No comments, unless they add context the code doesn't express

Don't add comments by default. A well-chosen variable/function name already documents the "what" — no comment is better than an obvious comment.

Comments are welcome when:
- the code is meant for other people to read/maintain (libraries, open source code, deliverables for third parties) and needs guidance the name doesn't carry;
- there's a non-obvious decision behind the code (a workaround, a magic constant, an execution order that matters for an external reason) — then the comment explains the **why**, never the **what**;
- explicitly requested.

```js
// Bad — comment just repeats the function name
// Calculates the order total
function calculateOrderTotal(order) { ... }

// Good — comment explains a non-obvious why
// Stripe's API rejects fractional cents; round before sending
const amountInCents = Math.round(total * 100);
```

## 2. DRY principle (Don't Repeat Yourself)

Before duplicating a piece of logic, stop and ask: does this already exist elsewhere in the project? If so, extract it into a reusable function/component/constant instead of copy-pasting.

This isn't a license to abstract prematurely — three similar lines used only once don't need to become a function. DRY kicks in when the same business rule, calculation, or structure repeats across multiple places and would need to change together if it ever changes.

## Language-specific rules

Explicit typing in TypeScript is a quality principle specific to that language — see [typescript.md](../code-style/typescript.md) in the `code-style` skill.
