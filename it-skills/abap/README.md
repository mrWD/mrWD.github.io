# ABAP in the app

The app runs a learner's ABAP on the [abaplint transpiler](https://github.com/abaplint/transpiler)
(ABAP to JavaScript) with the standard classes of
[open-abap-core](https://github.com/open-abap/open-abap-core), the tools the toolchain check
runs a course's ABAP on (`docs/language-runtimes/abap.md`). ABAP has no compiler outside an SAP
system: what a run prints is the transpiler's, not an SAP system's.

Committed here — the app's own:

- `runner.js` — how a program is run, every host loads it;
- `worker.js` — the browser's host, a Web Worker;
- `abap-host.html` — the phone's host, a page in a hidden WebView.

Built by `npm run build:abap` (`scripts/build-abap-runtime.mjs`), not committed, their versions
and SHA-256 in `manifest.json` beside them:

| File | What | Licence |
|---|---|---|
| `engine.js` | `@abaplint/core`, `@abaplint/transpiler`, `@abaplint/runtime` (with `temporal-polyfill`), `@abaplint/database-sqlite`, sql.js's loader, bundled and minified | MIT (each) |
| `library.json` | open-abap-core's classes as ABAP and transpiled, and `runtimes/abap` (the console of a class run, the training tables and their rows) | MIT; the app's own |
| `sql-wasm.wasm` | SQLite compiled to WebAssembly, from sql.js | sql.js MIT; SQLite public domain |
| `seal.js` | a copy of `public/python/seal.js` | the app's own |

The versions are pinned in `scripts/setup-abap.mjs` (transpiler 2.14.32, core 2.120.105,
runtime 2.14.32, database-sqlite 2.14.12, sql.js 1.17.0, open-abap-core `a9acc41662`). The
native projects get these files from `plugins/with-abap.js`; the web build serves them from here.
