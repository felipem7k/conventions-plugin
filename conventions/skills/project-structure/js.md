# Pure JS — project structure

Reference file for the `project-structure` skill. Established personal standard for a pure JavaScript project (no framework, no bundler-specific structure).

```
js/
├── main.js
├── components/
│   ├── navbar.js
│   ├── accordion.js
│   └── contactForm.js
├── services/
│   └── contact.js
└── utils/
    └── validation.js
```

- `main.js` — entry point; wires everything up (imports components, calls init functions).
- `components/` — self-contained UI pieces, one file per component.
- `services/` — code that talks to external systems (APIs, storage, etc.).
- `utils/` — pure helper functions with no UI or side effects (validation, formatting...).

Add one file per new component/service/util following this same pattern, instead of growing an existing file with unrelated code.
