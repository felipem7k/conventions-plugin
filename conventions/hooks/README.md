# Hooks

The skills in this plugin teach the conventions; these hooks enforce the part of them a
script can decide without judgment. A rule only becomes a hook when it is mechanically
verifiable — anything that needs interpretation (DRY, comment policy, early return,
identifier language) stays a skill on purpose, because a check that is wrong one time in
five teaches you to ignore every check.

All three are plain Node with no dependencies, and they run through the `args` exec form,
so no shell parses the paths.

## `validate-commit-message.js` — PreToolUse on `Bash`

Blocks `git commit` when the message breaks `conventions:git-conventions`: unknown or
missing type, header not in `<type>(<scope>)!: <description>` form, trailing period,
past-tense/third-person opener, or a `!` with no `BREAKING CHANGE:` footer.

Reads `-m`, `--message`, combined short flags (`-am`), POSIX heredocs and PowerShell
here-strings. Commits that reuse an existing message (`--amend --no-edit`, `-F`, `-C`,
`--fixup`, `--squash`) are left alone.

It **fails open**: if the command cannot be parsed, the commit goes through. An unusual
quoting form is far more likely than a bad message, and a validator that blocks on its
own confusion is worse than no validator.

## `check-code-style.js` — PostToolUse on `Write|Edit`

Reports violations of the four mechanically decidable rules in `conventions:code-style`:

- objects/tables collapsed onto one line
- CSS declarations sharing a line (including `<style>` blocks and inline `style` attributes)
- values padded into a vertical column
- indentation that is not 4 spaces (whole-file writes only — an edit inherits the
  surrounding file's indentation, so judging it there would be unfair)

Two deliberate limits keep it quiet:

- It only inspects **what was just written** — an `Edit` is judged on its `new_string`,
  never on the rest of the file. Editing a foreign file never produces a report about
  code you did not touch.
- It stays silent in any project that has its own formatter config (`.editorconfig`,
  Prettier, StyLua, Pint, Black/Ruff, or a `package.json` that depends on Prettier),
  walking up from the file to the filesystem root. The skill defers to the project's
  config, so the hook does too.

Exits 2, so the report reaches Claude as feedback rather than blocking the edit.

## `guard-project-structure.js` — PreToolUse on `Write`

`conventions:project-structure` says the layout must be proposed and confirmed before the
first file exists. Nothing enforced that, so this blocks the first `Write` that would
create a directory tree that does not exist yet, and points at the skill.

Fires **once per new tree per session** — retry the same write and it passes. Ignores
`.git`, `.claude`, `node_modules`, build output, and anything under the OS temp directory.

## Turning one off

Delete its block from `hooks.json`, or disable the plugin's hooks wholesale from `/hooks`.
