---
name: code-style
description: Personal code style conventions covering multi-line formatting for objects/arrays/CSS, double quotes, semicolons, arrow functions, early returns, indentation, and column alignment. Includes per-language reference files (Lua, TypeScript). ALWAYS use when writing or editing any piece of code (JS, TS, PHP, Python, Lua, CSS, SQL, etc.) in any project — not just when explicitly asked about "style" or "formatting". This includes writing a snippet inside a response, creating a new file, or editing an existing file.
---

# Code Style

These are personal formatting conventions applied to any code written, in any language and project. Apply them by default when generating or editing code — no need to be asked explicitly.

The reasoning behind these rules is always the same: code should be easy to read in a diff and easy to scan visually. When a specific project already has a linter/formatter configured (Prettier, ESLint, Pint, Black, StyLua...) that diverges from a rule below, **respect the project's config** — it exists to keep consistency with the team or with existing code, and that outweighs a personal preference in a repo that isn't solely owned by one person.

Naming and code quality principles (DRY, comments, typing) are covered by the `naming-conventions` and `code-principles` skills.

## 1. Objects, arrays, and lists span multiple lines

Objects/dictionaries with **key: value** pairs always go on multiple lines, one property per line — even with just one or two properties. Scanning "what does this object contain" becomes instant, and the diff of adding/removing a property stays clean (one extra line, not a whole line rewritten).

```js
// Good
const user = {
    name: "Alex",
    role: "backend"
};

// Bad
const user = { name: "Alex", role: "backend" };
```

Arrays of simple primitive values (strings, numbers) **can** stay on one line when short — there are no key:value pairs to scan here, so a single line doesn't hurt readability:

```js
// Acceptable — simple, short array
const colors = ["red", "blue", "green"];

// Prefer multiple lines as the list grows or items get complex
const endpoints = [
    "/api/users",
    "/api/orders",
    "/api/payments",
    "/api/webhooks/stripe"
];
```

Arrays of objects follow the object rule — each object in the array spans multiple lines:

```js
const products = [
    {
        id: 1,
        name: "Product A"
    },
    {
        id: 2,
        name: "Product B"
    }
];
```

This rule applies without exception even inside "compact" config arrays and for nested objects — don't collapse an inner object onto one line just because the outer object is short:

```js
// Good
const sections = [
    {
        id: "home",
        label: {
            pt: "Início",
            en: "Home"
        }
    }
];

// Bad — outer and nested object collapsed onto one line
const sections = [
    { id: "home", label: { pt: "Início", en: "Home" } }
];
```

The same logic applies in any language — associative arrays in PHP, dicts in Python, tables in Lua, etc.:

```php
// Good
$config = [
    "driver" => "mysql",
    "host" => "127.0.0.1",
];
```

```lua
-- Good
local config = {
    driver = "mysql",
    host = "127.0.0.1",
}
```

## 2. CSS always with one property per line

Never write CSS declarations on the same line as the selector, or stacked on a single line. This applies to standalone rules, blocks inside `<style>`, CSS-in-JS style objects, and even inline `style=""` when it has more than one property.

```css
/* Good */
.card {
    display: flex;
    gap: 12px;
    padding: 18px;
}

/* Bad */
.card { display: flex; gap: 12px; padding: 18px; }
```

## 3. Double quotes by default

Use double quotes (`"`) as the default in any language, except when the language/tooling itself has an established opposite convention — in that case, follow the language's convention:

- **JS/TS, PHP, Lua, CSS, HTML**: double quotes.
- **Python**: double quotes are also the default here (PEP 8 doesn't force a choice, but Black — the most common formatter — normalizes to double quotes).
- If a string needs quotes inside it, use the language's alternative (single quotes on the outside, or escaping) instead of switching the whole file's default.

## 4. Semicolons always in JS/TS

Even though optional in JavaScript/TypeScript, always terminate statements with `;`. It avoids subtle ASI (automatic semicolon insertion) bugs and makes the end of each statement unambiguous.

## 5. Never align values in columns

Don't use extra spaces to align keys, values, or assignment signs into a vertical column. Manual alignment breaks on the first diff (a longer key misaligns everything again), and most formatters don't reproduce that alignment, so it never survives for long.

```js
// Good
const home = {
    title: "Home",
    desc: "Your charts and stats will appear here."
};

// Bad — manually aligned in a column
const home = {
    title:        "Home",
    desc:         "Your charts and stats will appear here."
};
```

## 6. Arrow functions as the default in JS/TS

Prefer `const foo = () => {}` over `function foo() {}` in most cases. Only use `function` when you need a feature arrow functions don't have: hoisting (the function needs to be called before it's declared in the file) or dynamic `this` (e.g. an object/prototype method, a handler that depends on the caller's `this`).

## 7. Early return instead of nesting

Prefer exiting the function early on a negative condition rather than wrapping the rest of the body in an `else`. It reduces nesting and keeps the happy path easier to follow.

```js
// Good
function processOrder(order) {
    if (!order.isValid) {
        return null;
    }

    return finalizeOrder(order);
}

// Bad — unnecessary nesting
function processOrder(order) {
    if (order.isValid) {
        return finalizeOrder(order);
    } else {
        return null;
    }
}
```

## 8. Indentation: 4 spaces

Use 4 spaces for indentation in any language, unless the project already has an `.editorconfig`, linter, or established convention saying otherwise (in that case, follow what's already in the project to avoid a huge diff mixing styles).

## 9. No hard line-length limit

No need to artificially wrap lines to fit 80/100/120 columns. Wrap when a line genuinely becomes hard to read (long method chains, many arguments, a complex condition) — use judgment, not a fixed ruler.

## Language-specific rules

The rules above are universal. When a language has its own particularities dense enough to warrant a dedicated guide, they live in a separate reference file within this same skill — load the relevant file when working in that language:

- **Lua** → [lua.md](lua.md) — when to declare something `local` vs global, and the naming convention for globals.
- **TypeScript** → [typescript.md](typescript.md) — explicit typing on parameters/returns, `any` vs `unknown`.
