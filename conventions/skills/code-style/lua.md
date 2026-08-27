# Lua — language-specific rules

Reference file for the `code-style` skill. Besides the universal rules in `SKILL.md` (multi-line formatting, double quotes, indentation, etc.), Lua has this rule of its own:

## Prefer `local`, use global only when necessary

In Lua, declare functions and variables as `local` by default. A global function/variable pollutes the shared environment of the script (and in contexts like FiveM, of the entire resource or even other resources), is subject to name collisions, and gives no hint — just by looking at the declaration — of who else might be reading or overwriting that value.

Only declare something as global when it's actually **necessary**, typically when:
- another file/resource needs to access that function or variable directly by its global name (no exports, no require/module);
- the framework/environment requires a specific global name by convention (e.g. a callback or hook the runtime calls by name).

When a global is genuinely necessary, use `PascalCase` for its name — this creates an immediate visual distinction between "this is local to this file" (`camelCase`) and "this is shared with the rest of the resource/environment" (`PascalCase`), without needing to open the file to check for a `local` keyword.

```lua
-- Good — local in camelCase by default
local function grantLicense(player, productId)
    if not player or not productId then
        return false
    end

    return licenses.create(player.identifier, productId)
end

local productConfig = {
    id = "skinshop",
    price = 49.90,
}

-- Good — global that's actually necessary, in PascalCase so it's obviously shared
function GrantLicense(player, productId) ... end

-- Bad — unnecessary global
function grantLicense(player, productId) ... end
productConfig = { ... }

-- Bad — global exists, but in camelCase (can't tell it apart from a local)
function grantLicense(player, productId) ... end
```

Naming note: the most common convention in the Lua community (including FiveM frameworks like ESX/QBCore) is `snake_case` for locals, but `camelCase` is still the preferred convention here — follow it unless the project already has an established `snake_case` convention (in that case, stay consistent with existing code). This `camelCase` rule applies to locals; for globals, use `PascalCase` as described above.
