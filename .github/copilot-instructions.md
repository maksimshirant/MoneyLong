# Copilot / AI Agent Instructions for MoneyLong

This file gives repository-specific guidance to quickly get productive when editing or extending MoneyLong.

High-level overview
- Stack: React + TypeScript + Vite (see [package.json](package.json)).
- UI library: Ant Design (locale set to Russian in [src/main.tsx](src/main.tsx)).
- Storage: SQLite in the browser via `sql.js` (see [src/utils/sqlite.ts](src/utils/sqlite.ts)). The DB is persisted to `localStorage` under the key `moneylong_sqlite_db` and autosaved every second.
- Users: app has two built-in users: `София` and `Максим` (see `User` type in [src/models/types.ts](src/models/types.ts)).

Key architectural notes
- Single-page UI: `src/App.tsx` initializes DB with `initDatabase()` then loads per-user data via `loadAppData(user)`.
- DB access pattern: all reads/writes go through `src/utils/sqlite.ts` functions (e.g. `saveWallet`, `saveCategory`, `saveTransaction`, `loadAppData`). Prefer using these exported helpers instead of touching LocalStorage or SQL directly.
- Schema is created in `createSchema()` inside `src/utils/sqlite.ts`. If you add new tables/columns, update `createSchema()`, export/import logic, and any load/save helpers.
- Default categories are inserted automatically per user; their IDs follow the pattern `default_expense_{user}_{index}` / `default_income_{user}_{index}`.

Developer workflows
- Install and run locally:
  - `npm install`
  - `npm run dev` (Vite dev server)
  - `npm run build` (TypeScript compile + Vite build)
  - `npm run preview` to preview production build
- Debugging DB state: use browser DevTools → Application → Local Storage → `moneylong_sqlite_db`. To recreate schema or reset data, clear the key and reload.

Project-specific conventions
- Type definitions: central types are in [src/models/types.ts](src/models/types.ts). Use these types for component props and sqlite helpers.
- Persistence layer: treat `src/utils/sqlite.ts` as the single source of truth for persistence. It uses synchronous sql.js APIs; functions like `loadAppData()` return plain JS objects (not Promises), except `initDatabase()` which is async.
- UI language: user-visible strings are Russian; keep new UI text consistent with Russian localization.
- Icons: default category icons reference Ant Design icon component names (e.g. `ShoppingCartOutlined`). When adding categories or storing icon values, use the same naming convention so components can map them to Ant icons.

Common edits and examples
- To add a new persistent field to `Wallet`:
  1. Update `Wallet` in [src/models/types.ts](src/models/types.ts).
  2. Add the column in `createSchema()` and migration logic if necessary.
  3. Update `saveWallet()` / `loadAppData()` to read/write the new column.
- To add a new top-level page/component: create a component under `src/components/` and integrate it into `src/App.tsx` via props/state. Follow existing patterns used by `Toolbar` and `TransactionView`.

Integration points and gotchas
- `sql.js` locateFile uses `https://sql.js.org/dist/` CDN (see `initDatabase()`), so offline or restricted environments may need alternate hosting.
- Autosave interval: DB is saved every second via `setInterval(saveDatabase, 1000)`. Be cautious when performing bulk DB imports/exports—consider temporarily disabling autosave or batching writes.
- The app filters data by `user` at SQL query time (see `loadAppData()`), not by separate DB instances.

If you change DB format
- Provide a migration path: update `initDatabase()` to detect old schema and migrate or re-create safely. Document the migration in a short comment in `src/utils/sqlite.ts`.

Files to inspect when making changes
- [src/utils/sqlite.ts](src/utils/sqlite.ts) — schema, persistence, and helpers
- [src/models/types.ts](src/models/types.ts) — canonical types
- [src/App.tsx](src/App.tsx) — app lifecycle, where data is loaded and wired into components
- [src/main.tsx](src/main.tsx) — locale and app bootstrap
- [package.json](package.json) — scripts and dependencies

When in doubt
- Prefer using exported helpers from `src/utils/sqlite.ts` for persistence.
- Run `npm run dev` and use browser DevTools to inspect `moneylong_sqlite_db` for reproducing issues.

Please review and tell me which sections need more detail or concrete examples to help you or an AI agent work on features or bugfixes.
