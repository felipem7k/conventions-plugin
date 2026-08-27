# TypeScript — language-specific rules

Reference file for the `code-style` skill. Besides the universal rules in `SKILL.md` (multi-line formatting, double quotes, semicolons, arrow functions, indentation, etc.), TypeScript has this rule of its own:

## Explicit typing whenever possible

Prefer annotating types explicitly rather than relying solely on the compiler's inference — on function parameters, function return types, and variables where the type isn't obvious at a glance. TypeScript's inference is great for reducing noise in trivial cases (`const x = 5` doesn't need `: number`), but at function signatures and module boundaries, an explicit type documents the contract and catches errors earlier — before anyone has to read the implementation to know what goes in and out.

```ts
// Good — parameters and return type explicitly annotated
function calculateDiscount(order: Order, coupon: Coupon): number {
    if (!coupon.isValid) {
        return 0;
    }

    return order.subtotal * coupon.rate;
}

// Acceptable — type is obvious from the literal, inference is enough
const maxRetries = 3;

// Avoid — implicit return and parameters on an exported/public function
function calculateDiscount(order, coupon) {
    ...
}
```

Avoid `any` — prefer `unknown` (with a type guard/narrowing) when the type genuinely isn't known ahead of time, or model the real type when it is known.
