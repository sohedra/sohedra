# Web playground

A SvelteKit app for trying the web components in real pages: sign-up and settings pages, and the
same form built with SvelteKit remote functions, TanStack Form and Formisch.

```sh
pnpm -F @sohedra/playground-web dev    # http://localhost:5300 lists every page
```

## Tests

The tests run in Playwright. Name one browser per run:

```sh
pnpm -F @sohedra/playground-web test:e2e --project chromium
pnpm -F @sohedra/playground-web test:e2e --project webkit
```

To run one file, put its name before `--project`:

```sh
pnpm -F @sohedra/playground-web exec playwright test tests/forms/remote.spec.ts --project chromium
```

They start their own server on port 5300. If you're already using that port, choose another with
`PLAYGROUND_PORT=5320`. Firefox is turned off for now.

Each page's tests are in the matching folder under `tests/`. If you find a bug in a component, add a
small page under `/repro` and a test marked `test.fail()`. Playwright tells you when the bug is
fixed, and you can remove the mark.
