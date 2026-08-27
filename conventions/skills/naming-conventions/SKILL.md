---
name: naming-conventions
description: Personal naming conventions covering camelCase/PascalCase/snake_case per language, English code identifiers with UI text in the target locale, and per-ecosystem naming rules. ALWAYS use when writing or editing any piece of code (JS, TS, PHP, Python, Lua, CSS, SQL, etc.) in any project, whenever naming variables, functions, classes, files, or keys — not just when explicitly asked about "naming".
---

# Naming Conventions

These are personal naming conventions applied to any code written, in any language and project. Apply them by default when naming something — no need to be asked explicitly.

Formatting (indentation, quotes, multi-line rules, etc.) and quality principles (DRY, comments, typing) are covered by the `code-style` and `code-principles` skills.

## 1. Code in English, UI text in the local language

Code identifiers — variables, functions, classes, properties, file names, internal object keys — always stay in **English**, regardless of what language the project targets.

Strings shown to the end user (labels, messages, UI text, page content) can and should be written in whatever language makes sense for the product's audience — e.g. Portuguese for a Portuguese-speaking user base.

```js
// Good
function getUserOrders(userId) {
    return orders.filter((order) => order.userId === userId);
}

const errorMessage = "Não foi possível completar o pagamento.";

// Bad — identifier not in English
function buscarPedidosDoUsuario(idUsuario) { ... }
```

Exception: if explicitly asked for code in a specific language (e.g. teaching material, sample code for someone who only reads that language), follow that instruction instead.

## 2. Naming: each language's own convention

Follow the idiomatic convention of the language/ecosystem instead of forcing a single style everywhere:

- **JS/TS, PHP, Lua**: `camelCase` for variables/functions, `PascalCase` for classes/components.
- **Python, SQL**: `snake_case` for variables/functions, `PascalCase` for classes (Python).
- Truly immutable/global constants can use `SCREAMING_SNAKE_CASE` where the language has that custom (JS/TS, Python).

Note on Lua: the `camelCase` above applies to **local** variables/functions. Lua has an additional rule of its own about naming globals in `PascalCase` (and about preferring `local` in general) — see [lua.md](../code-style/lua.md) in the `code-style` skill.
