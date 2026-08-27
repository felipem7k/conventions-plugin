# Pure CSS — project structure

Reference file for the `project-structure` skill. Established personal standard for a pure CSS project (no framework, no preprocessor).

```
css/
├── main.css
├── base/
│   ├── reset.css
│   ├── variables.css
│   ├── globals.css
│   └── typography.css
├── layout/
│   ├── container.css
│   ├── header.css
│   └── footer.css
├── components/
│   ├── button.css
│   ├── card.css
│   ├── form.css
│   └── accordion.css
└── pages/
    └── home.css
```

- `main.css` — imports everything else, in this order: `base/` → `layout/` → `components/` → `pages/`.
- `base/` — reset, CSS custom properties/variables, global element defaults, and typography.
- `layout/` — structural pieces shared across pages (container, header, footer).
- `components/` — reusable UI pieces, one file per component.
- `pages/` — page-specific rules that don't belong in a shared component.

Add one file per new component/page following this same pattern, instead of growing an existing file with unrelated rules.
