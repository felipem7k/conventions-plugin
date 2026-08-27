---
name: project-structure
description: Personal convention for how a new project (or a new self-contained part of one) is organized into folders/files, per language or stack. ALWAYS use before scaffolding anything — before creating the first file or folder of a project, or of a new isolated part of an existing one (e.g. adding a CSS or JS layer). Checks for an already-established personal standard (pure CSS, pure JS, ...) first; researches the most idiomatic structure for the stack when none exists yet. Either way, always confirms the proposed structure with the user before creating anything.
---

# Project Structure

Personal convention for deciding a project's folder/file layout before writing its first file. Applies to a brand-new project and to a new self-contained part of an existing one (e.g. adding a CSS or JS layer to a project that didn't have one yet).

## Workflow

1. **Identify the language/stack** being scaffolded (e.g. "pure CSS", "pure JS", "Node/Express API", "React app"...).
2. **Check for an existing personal standard.** If one of the reference files below already documents a structure for this stack, use it directly — no need to research.
3. **No standard yet? Research it.** Look up the most idiomatic/recommended structure for that language, framework, or ecosystem (official docs, widely adopted community conventions) before proposing anything ad hoc.
4. **Present the proposed structure to the user as a folder tree and ask if it's what they want, before creating any file or folder.** Never scaffold silently — confirming first avoids redoing the whole layout after files already exist.
5. **Use whatever the user confirms**, including any changes they ask for.

## Known personal standards

- **Pure CSS** → [css.md](css.md)
- **Pure JS** → [js.md](js.md)

## Stacks without a documented standard yet

When a researched structure gets confirmed by the user for a stack not listed above, offer to save it as a new reference file here (same pattern as `css.md`/`js.md`), so future projects in that stack skip straight to confirmation instead of researching again.
