# Web playground

A SvelteKit app that runs `@sohedra/primitives-web` the way apps use it: with SvelteKit remote
functions, TanStack Form and Formisch, with JavaScript off, and on realistic pages. Its Playwright
specs run in Chromium and WebKit. It is private and never published.

```sh
pnpm -F @sohedra/playground-web dev        # http://localhost:5300, the index of every scenario
pnpm -F @sohedra/playground-web check      # svelte-check
pnpm -F @sohedra/playground-web build      # a production build (adapter-node)
```

## Before you run anything

- **Set your own port.** The dev and preview servers and the specs read `PLAYGROUND_PORT` (default
  5300), and the specs never reuse a server already on it, so pick one nobody else uses.
- **Run the specs through `scripts/test-slot.sh`** and check the exit code, not the output.
- **One browser per run,** so each engine's numbers come from its own run.

From the repository root:

```sh
PLAYGROUND_PORT=5320 scripts/test-slot.sh pnpm -F @sohedra/playground-web test:e2e --project chromium
PLAYGROUND_PORT=5320 scripts/test-slot.sh pnpm -F @sohedra/playground-web test:e2e --project webkit
PLAYGROUND_PORT=5320 scripts/test-slot.sh pnpm -F @sohedra/playground-web exec playwright test tests/forms/remote.spec.ts --project chromium
PLAYGROUND_PORT=5320 scripts/test-slot.sh pnpm -F @sohedra/playground-web exec playwright test --project webkit -g "keyboard alone"
```

Name the files before `--project`, which takes every name after it. The script is `test:e2e`, not
`test`, so the root `pnpm test` leaves it out. Firefox is configured off in `playwright.config.ts`:
it doesn't launch on the maintainer's machine yet.

Playwright builds the app in development mode (`vite build --mode development` with
`NODE_ENV=development`) and serves it with `vite preview`: bundled, so pages load fast, with
Svelte's development warnings on, so a hydration mismatch reaches the console.

## Layout

Specs mirror the routes, as the packages' tests mirror their source, with the kind as the file's
suffix. There is no flat `tests/*.spec.ts`.

| Route             | Spec                                       | What it holds                                  |
| ----------------- | ------------------------------------------ | ---------------------------------------------- |
| `/`               |                                            | The index of every scenario                    |
| `/forms/remote`   | `tests/forms/remote.spec.ts`               | The signup form on a SvelteKit remote `form()` |
|                   | `tests/forms/remote.enhancements.spec.ts`  | The same route with JavaScript off             |
| `/forms/tanstack` | `tests/forms/tanstack.spec.ts`             | The signup form on TanStack Form               |
| `/forms/formisch` | `tests/forms/formisch.spec.ts`             | The signup form on Formisch and Valibot        |
| `/apps/signup`    | `tests/apps/signup.kitchen-sink.spec.ts`   | An account signup page on Sohedra's Form       |
| `/apps/settings`  | `tests/apps/settings.kitchen-sink.spec.ts` | A settings page on Sohedra's Form              |
| `/repro/<name>`   | `tests/repro/<name>.spec.ts`               | One bug's reproduction                         |

- The application pages (`/apps/*`) use `Input`, as an app developer would; the form routes
  (`/forms/*`) use `Field.Control`, on purpose, so both public paths stay tested.
- `src/lib/signup.ts`: the signup form every form route renders, so their results compare: a name
  (required, three characters or more), an email, a plan (a required Select), the terms (a required
  Checkbox), a contact method (a RadioGroup) and the newsletter (a Switch). Its messages and its
  Valibot schemas, one over values and one over submitted `FormData`, live there.
- `src/lib/plan-select.svelte` and `src/lib/contact-radio-group.svelte`: the signup form's Select
  and RadioGroup, which each library binds with `bind:value`.
- `tests/fixtures.ts`: `open()` (loads a route and waits for hydration), `consoleProblems` (every
  console warning and error, from before the page loads), `setLikeAutofill()`, `axe()` and
  `nextKey()` (WebKit's Tab skips links and buttons, so the keyboard specs press Option+Tab there).
- `tests/forms/signup-form.ts`: the signup form's controls by role and name, and the steps that fill
  it in.
- `/forms/remote?validate=server` leaves out the browser's constraints, so every error comes from
  the server.

## Kinds

| Kind          | Files                          | Covers                                                                                                                                                                                                      |
| ------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Behavior      | `<route>.spec.ts`              | One form library: what reaches the library and the app (values both ways, a submit), validation messages through Field (`invalid`, `Field.Error`, `aria-invalid`, `data-invalid`), dirty and touched, reset |
| Enhancements  | `<route>.enhancements.spec.ts` | The route with JavaScript off: the server's HTML (names, values, native constraints, roles and names), what a native submit posts, and the server's errors on the page it returns                           |
| Kitchen sinks | `<route>.kitchen-sink.spec.ts` | A whole page: filled with the keyboard alone, its accessibility tree (an aria snapshot), axe, no console warning from server rendering through hydration, autofill and script sets on each native input     |
| Reproductions | `tests/repro/<name>.spec.ts`   | One bug, against its own route                                                                                                                                                                              |

## A bug in the primitives

The playground doesn't fix the primitives. A spec that finds a bug stays, marked `test.fail()` (or
`test.fail(condition, …)` for one engine) with a one-line comment naming the bug, and the bug goes
to the porting queue's findings list with its route, spec and suspected cause. A small reproduction
of it gets its own `/repro/<name>` route and spec. When the fix lands, the spec passes, Playwright
reports the unexpected pass, and the mark comes off.
