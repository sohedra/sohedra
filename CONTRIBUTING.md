# Contributing

Thanks for your interest in Sohedra. The project is in early development and nothing is published
yet.

Everyone taking part follows the
[Code of Conduct](https://github.com/sohedra/.github/blob/main/CODE_OF_CONDUCT.md). To report a
security vulnerability, follow the
[security policy](https://github.com/sohedra/.github/blob/main/SECURITY.md) instead of opening an
issue.

## Where to start

- **A bug:** open an issue with the bug report form. Search first: someone may have reported it
  already.
- **A question:** ask in [Q&A](https://github.com/sohedra/sohedra/discussions/categories/q-a).
- **A feature idea:** post it in
  [Ideas](https://github.com/sohedra/sohedra/discussions/categories/ideas).
- **A design proposal:** open an
  [RFC](https://github.com/sohedra/sohedra/discussions/categories/rfcs) (see
  [How decisions are made](#how-decisions-are-made)).

Bug fixes, docs and tests can go straight to a pull request. A new feature, an API change or a new
package needs the approach agreed in an issue or an RFC first, before you write code.

## Reporting a bug

The bug report form asks where the bug happens (web or native, which platform, Lynx Explorer or your
own build) and for the versions you use.

- **A reproduction is required.** While nothing is published, that is a branch in your fork of this
  repository that changes a playground until it shows the bug.
- **Does it happen without Sohedra?** If you can check it in plain Svelte, SvelteKit or Lynx, say
  so: it tells us whether the bug belongs upstream. "Didn't try" is a fine answer.
- An issue without a reproduction gets `status:needs-repro` and is closed after 7 days without one.
  An issue waiting for your answer gets `status:needs-info`; we remind you after 14 days and close
  it after 21.

## Setup

You need Node.js 26.13.1 or later and pnpm 12.29.0 (see `devEngines` in `package.json`). On Windows,
clone with symbolic links on (`git clone -c core.symlinks=true`), which the agent skills in
`.claude/skills/` are.

```sh
pnpm install
```

`pnpm install` also sets up a git hook that formats and lints the files you commit.

pnpm refuses a dependency version published less than a day ago. Use an older version; exceptions
are the maintainer's call.

## Checks

Run these before you mark a pull request ready for review.

```sh
pnpm lint
pnpm format:check
pnpm check
pnpm build
pnpm test
```

`pnpm -F <package> test` runs one package's tests, and `pnpm test:affected` runs what your change
reaches in every mode (see [Tests](#tests)). `pnpm lint:fix` and `pnpm format` fix most problems
automatically. `pnpm lint` also checks the repository itself (labels, agent files and package
setup). CI also checks spelling with [typos](https://github.com/crate-ci/typos); with
[pipx](https://pipx.pypa.io) installed, `pipx run typos` runs it locally. A word it flags that is
spelled as it must be goes in `.typos.toml`, with the reason.

## Pull requests

Pull requests are squash-merged: the title becomes the commit on `main`, and the description becomes
its message.

- **One change, in one package,** unless the change must land in several packages together.
- **Open it as a draft** while you work, and mark it ready once its test plan has run. Drafts run
  only the fast checks.
- **Allow edits from maintainers,** so small fixes don't need another round. Pull requests that
  don't allow it may be closed.
- **Tests:** a change in behavior comes with a test that fails without it. Don't add a test that
  already passes, or one that only checks a mock of the code you changed.
- **Docs:** an API change updates its docs and its doc comments in the same pull request.
- A changed test assertion, server output or public type is a change in behavior: say so in the
  description.
- You can have at most 2 pull requests open at a time.
- A pull request waiting on you gets `status:needs-info`; we remind you after 14 days and close it
  after 21.

### Title

Use [Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`.

- **Type:** `feat`, `fix`, `perf`, `refactor`, `test`, `docs` or `chore`.
- **Scope:** the package's folder name (`lynx`, `haptics`), or the component in the UI packages
  (`slider`). Use `deps` for dependency updates. Leave it out for a change across the repository.
- **Summary:** lowercase, starting with a verb, with no period at the end. Name a platform in the
  summary, not the scope. The whole title is 72 characters at most.
- **Breaking change:** add `!` before the colon, and start a paragraph of the description with
  `BREAKING CHANGE:` saying how to migrate.

An upgrade of Lynx or Svelte changes what users run, so it gets its own pull request, typed against
the package it changes.

```text
feat(lynx): add the Svelte binding for Lynx
fix(haptics): stop the double tap on Android
refactor(slider)!: rename the onValueChange prop to onChange
chore(deps): update oxlint to 1.94
feat(lynx): move to Lynx 3.10
```

Commits on your branch use the same style.

### Description

Reviewers read the whole description, and it stays in the history, so keep it short:

- **Why:** one or two sentences: the problem as a user meets it, and its cause. Link the issue:
  `Closes #12`.
- **Changes:** one line per bullet, five at most. Name an option you rejected only if a reviewer
  would ask about it.
- **Test plan:** one line per bullet: what you ran, on which device, simulator or browser, and the
  result. Say once that the new tests fail without the change; don't list the checks CI runs.
  Screenshots for visible changes on each platform.
- **Evidence,** only if a reviewer would want to check it (a run that fails without the change, a
  measurement): a collapsed `<details>` block after the test plan.

Leave out file paths with line numbers, commit hashes, engine internals and how you found the
problem, unless the pull request is about them; they belong in the issue. No checklists.

```markdown
## Why

A listener that stopped during a host event made lynx-core's emitter skip the next listener.

## Changes

- The binding lets go of a host event a microtask later, after the emitter finishes.

## Test plan

- A thread test where the first listener stops during the event; it fails without the change.
- Android, Lynx Explorer: the playground opens and its buttons work.
```

## AI tools

AI tools are welcome, and the maintainer builds Sohedra with AI agents too: the repository's agent
instructions and skills are public. These rules protect review time:

- **You are the author.** Understand every line you submit and be able to explain it.
- **Write in your own words.** Don't paste model output into issues, pull requests or comments.
- **A person sends every message.** Don't let an agent open issues or pull requests, or post reviews
  or comments, on its own. Don't mass-submit.
- **Say how you used AI** in one bullet of your pull request's Changes. Don't add tool trailers such
  as `Co-Authored-By` for an AI tool.
- **Keep the license clean.** Don't submit output that copies third-party code unless its license is
  compatible and you credit it, and use only tools whose terms let you license the output under
  Apache-2.0.

Issues and pull requests that don't meet these rules may be closed without review.

## Code structure

| Folder                                                             | Holds                                                                                                                                              | May import                                                      |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `packages/lynx` (`@sohedra/lynx`)                                  | The binding for Lynx: Svelte's custom renderer on the background thread, Lynx's elements on the main thread, the build plugin and the test library | Nothing of this repository                                      |
| `packages/binding-opentui` (`@sohedra/opentui`)                    | The binding for OpenTUI in the terminal, on Node.js and Bun                                                                                        | Nothing of this repository                                      |
| `packages/primitives-core`                                         | The components' state and decisions, for every platform, without the DOM                                                                           | `svelte`, `esm-env`, `@floating-ui/core`                        |
| `packages/primitives-web`, `primitives-lynx`, `primitives-opentui` | The components on one platform                                                                                                                     | Core and their platform's binding (OpenTUI itself: types only)  |
| `modules/<name>`                                                   | A Lynx module any Lynx app can use, whatever its framework, such as `lynx-polyfill`                                                                | Nothing of this repository; its `svelte` subpath imports Svelte |
| `playgrounds/<name>`                                               | Apps that run the packages in a browser (`web`), on a phone (`lynx`) or in a terminal (`opentui`)                                                  | Any package                                                     |
| `scripts/`                                                         | The repository's own checks, which `pnpm lint` runs, the test slots and the test plan                                                              |                                                                 |
| `.agents/`                                                         | The skills for working here and one expert per platform (Svelte, Lynx)                                                                             |                                                                 |

- A folder is its npm name without `@sohedra/`. A binding's folder is `binding-<platform>`; the Lynx
  binding is still in `packages/lynx`.
- A package that runs on more than one platform says so in its manifest
  (`"sohedra": { "runsOn": ["web", "lynx"] }`) and never imports a binding. Only a binding touches
  Svelte's custom-renderer API or Svelte's internals.
- Each package keeps its own settings: `tsconfig.json` (the root has none), build output in its
  `.gitignore`, anchored (`/lib/`), and an `.oxlintrc.jsonc` extending the root's, which sets which
  folder may import which.
- Each package's `README.md` says what it is and how to test it. The internals sit beside their
  code: [the primitives](packages/primitives-core/ARCHITECTURE.md) with
  [their words](packages/primitives-core/GLOSSARY.md),
  [the Lynx binding's threads](packages/lynx/ARCHITECTURE.md), and
  [which component each package has](docs/components.md).

## Code

Write code a skilled team would be glad to read, review and extend: readable first, then fast. Each
rule a script can hold is a check in `pnpm lint`, whose message says what to do. The primitives add
their own rules ([ARCHITECTURE.md](packages/primitives-core/ARCHITECTURE.md)).

- **Style.** American English, second person, present tense, active voice, in code, docs, commits
  and pull requests. Headings in sentence case. Platforms in the order "iOS, Android and web";
  version ranges as "Lynx 4.2 and later". File names in kebab-case, Svelte components too. Local
  names in markup are declaration tags (`{const x = $derived(y)}`), never `{@const}`. `pnpm format`
  sorts imports and moves a comment written right above an import with it, so a file's first comment
  needs a blank line after it.
- **Shape.** Functions first; a class only where state and identity live. Named exports, except
  where a host reads the default export. An exported function with more than two arguments takes an
  options object, unless a standard or a host dictates its signature. A boolean that picks what a
  function does is a named option (`close({ immediate: true })`). `interface` for an object shape,
  `type` for a union, a function type or a mapped type.
- **Types.** Exported functions state their types. A type escape (`as`, `any`, `@ts-expect-error`)
  sits only at a boundary, such as a thread entry or an untyped Svelte or Lynx API, with a one-line
  `Boundary:` comment naming the published type that doesn't fit and why. `unknown` and narrowing,
  never `any`.
- **Design.** Match by identity (a key, a mark, a resolved path), not by position or text. Ask the
  source of truth (the bundler's resolved module, the compiler's AST) instead of guessing. Each
  decision lives in one place, and the other place asks. A `catch` reports, rethrows, or says why
  ignoring is correct. Wait for a condition, never for time: the delays that exist are behavior, a
  prop or a named constant. Handle the general case, or refuse it loudly.
- **Files.** Each top folder of a package has one `index.ts`, its face to the other folders. A
  folder or file is named for what it holds; no `shared`, `helpers` or `utils`. In the Lynx binding,
  a file's thread is in its name, `*.bts.ts` or `*.mts.ts` (Lynx's background and main-thread
  scripts), and only `src/common/lynx/` also groups them in `bts/` and `mts/`; a concept with halves
  for both threads has no `index.ts`, and `src/common/` holds what every concept uses; nowhere else
  is a folder named `common`. A file over 400 lines must be one concept.
- **Comments** say what the code can't: a constraint, a reason, a trap, in three lines at most.
  Never what the next line does, and never the history of a change: that goes in the pull request.
  Every effect has one saying what it keeps in step. Every public API has a doc comment: the API
  reference is generated from them. The one marker is `// TODO(refactor): …`, saying what and why.
- **Errors and warnings.** The first line is a plain sentence saying what went wrong, in the
  developer's names. Then where (thread, component, `file:line:col`), one concrete next step, and a
  docs link with a stable snake_case code. Each area of a package keeps one catalogue of its
  messages, each with its fix line and docs page, and every message has a snapshot test. Warnings
  appear only in development builds, once per place. On Lynx, errors go through `lynx.reportError`.
- **Workarounds.** Code that exists because of something outside our control carries a `@workaround`
  tag where it lives, with a name, a kind (`lynx-limit`, `lynx-bug`, `lynx-gap`, `svelte-internal`,
  `browser-bug` or `tooling`), the upstream issue if there is one, and when it can go:
  `/** @workaround proxy-accessor-setter kind=lynx-bug delete-when="…" */`. A test generates the
  list of tags, the checklist for an upgrade. In a `//` comment the tag is the last line.
- **Performance.** Per-frame math is a pure function over plain values, outside any store, so Lynx
  can run it on its main thread. A handler that runs on every pointer move allocates nothing it can
  avoid. Listeners exist only while needed. Measure before optimizing, and say what you measured.

## Tests

Tests live in each package's `tests/` folder and test public behavior through the public entry. Each
package's `AGENTS.md` says how its tests are laid out; the primitives' kinds of test are in
[ARCHITECTURE.md § Tests](packages/primitives-core/ARCHITECTURE.md#tests).

- **Run browser and device tests through `scripts/test-slot.sh`.** It waits for one of two
  machine-wide slots (`SOHEDRA_TEST_SLOTS` changes the count). `pnpm test:affected` does it for you.
- **Every command that starts a server sets its own port.** Vitest's browser mode picks a free port
  itself. The Lynx playground serves on rspeedy's default port, 3000, which a phone points at
  (`adb reverse tcp:3000 tcp:3000`): check first that nothing else serves there
  (`lsof -iTCP:3000 -sTCP:LISTEN`).
- **Check the exit code, not the output**, and report each mode's numbers from that mode's own run.
- **One retry, in CI only.** CI retries a failed browser test of `primitives-web` once, and a test
  that passes only on retry shows as an error annotation, "Passed only on retry". A flake is
  reproduced (run the file in a loop), then fixed. A failure under load isn't proof: rerun the file
  alone before you change code for it.

```sh
pnpm test                                          # every package, as CI does
pnpm -F @sohedra/primitives-web test switch        # one package, files whose path matches
pnpm test:affected                                 # what this branch reaches, in every mode
pnpm test:affected --dry                           # the same plan, printed
```

The primitives run in more than one mode:

| Package           | Command             | Mode                             |
| ----------------- | ------------------- | -------------------------------- |
| `primitives-core` | `test`              | Normal                           |
| `primitives-core` | `test:async`        | Svelte's `experimental.async` on |
| `primitives-web`  | `test`              | `ssr` and `browser (chromium)`   |
| `primitives-web`  | `test:async`        | The same, async, on a slice      |
| `primitives-web`  | `test:webkit`       | `ssr` and `browser (webkit)`     |
| `primitives-web`  | `test:webkit:async` | The same, async                  |

`primitives-web`'s async modes run the `.async` files and the lifecycle, transitions, focus,
hydration and detached-triggers files. `pnpm test` runs only each package's `test`.
`pnpm test:affected` runs `vitest related` on the changed files in every mode, so a change to core
reaches the web's tests too. Run one mode by hand with
`scripts/test-slot.sh pnpm -F @sohedra/primitives-web test:webkit:async switch`.

**Coverage** never drops below the package's `tests/coverage-baseline.json`; a pull request that
raises it may raise the file. Only a whole run (a bare `pnpm test`, or CI's merged shards) checks
the floor. Every package runs `publint` on its packed package, and every public entry has type
tests, run against the packed package on TypeScript 6.0 and later.

**CI** runs the same jobs on a ready pull request and on a push to main, on Linux with the
repository's own Node.js; a draft runs only the checks without the build, and a change to Markdown,
`.agents/` or `.claude/` alone skips the tests.

- **Checks:** zizmor, typos, `pnpm lint`, `format:check`, `check` and `build`.
- **Tests,** in parallel jobs: core in both modes; `primitives-web` in Chromium, both modes, in
  three shards; `@sohedra/lynx` in two shards, whose reports a coverage job merges to check the
  floor; the other packages' suites in one job; the web playground's check, build and Chromium
  specs.
- **PrimJS:** the polyfill's `test:primjs`, when a change touches the polyfill; on main, also the
  lockfile or the workflow.

What CI doesn't run, run by hand when a change reaches it:

```sh
# primitives-web in WebKit and Firefox, both modes
scripts/test-slot.sh pnpm -F @sohedra/primitives-web test:webkit
scripts/test-slot.sh pnpm -F @sohedra/primitives-web test:webkit:async
scripts/test-slot.sh pnpm -F @sohedra/primitives-web exec vitest run --project ssr --project "browser (firefox)"
scripts/test-slot.sh pnpm -F @sohedra/primitives-web exec vitest run --mode async --project ssr --project "browser (firefox)"
# the web playground in WebKit
scripts/test-slot.sh pnpm -F @sohedra/playground-web test:e2e --project webkit
# more generated pages, with a new seed each time
GENERATED_RUNS=300 GENERATED_SEED=<n> pnpm -F @sohedra/lynx test tests/threads/generated
# @sohedra/opentui with Bun on the path, and on the oldest Node.js it claims (26.4.0)
REQUIRE_BUN=true pnpm -F @sohedra/opentui test
(cd packages/binding-opentui && ./node_modules/.bin/vitest run)
# @sohedra/lynx packed and installed into a fresh app, on each Node.js line it claims;
# --versions floor with pnpm on Node.js 22.22.2
node packages/lynx/scripts/consumer.ts --manager <pnpm|npm|yarn|bun> [--versions newest|floor]
```

macOS and Windows: `pnpm test` on that system. Vitest's browser mode saves a screenshot of each
failed test under the package's `.vitest/` (ignored by git).

## Releases, deprecation and support

Nothing is published yet. Once it is:

- **Versions:** each package has its own semantic version. Before 1.0, a breaking change bumps the
  minor version and still comes with migration notes.
- **Experimental options** (under `experimental`) may change in any minor release and are not
  covered by semantic versioning or security advisories.
- **Deprecation:** an API is deprecated in a minor release. It keeps working, its doc comment names
  the replacement, and it logs a warning in development. It is removed in the next major release. A
  replacement becomes the default only once it does everything the old API did.
- **Majors** come with a migration guide, and with a codemod when the change is mechanical.
- **Support:** the latest minor release gets all fixes. The previous major's last minor gets
  security and critical fixes for 6 months after the new major ships. Older versions get none.
- **Platforms:** Sohedra supports one Lynx version at a time, and the Node.js versions in Active or
  Maintenance LTS.

## How decisions are made

The maintainer decides. A design question starts as an
[RFC](https://github.com/sohedra/sohedra/discussions/categories/rfcs) or an issue: the problem, the
design, how we teach it, the drawbacks and the alternatives. A big feature ships first under
`experimental` options, with a feedback discussion. Settled design decisions are listed in each
expert's `decisions.md` (`.agents/experts/`), and planned breaking changes are announced in
[Announcements](https://github.com/sohedra/sohedra/discussions/categories/announcements).

## How issues are triaged

1. A new issue gets `status:needs-triage` from its form.
2. The maintainer checks its type and closes it if the form was ignored, or as a duplicate.
3. A bug without a reproduction gets `status:needs-repro`.
4. A bug that needs a fix in Lynx, Svelte or SvelteKit first gets `blocked:lynx`, `blocked:svelte`
   or `blocked:sveltekit`, with a link to the upstream issue.
5. Otherwise it gets a `pkg:` label, a `platform:` label when only some platforms are affected, and
   a priority, and `status:needs-triage` is removed. An open issue without it is accepted.

Priority is GitHub's Priority field: **Urgent** for something broken or vulnerable for most users,
**High** for something that breaks documented behavior, **Medium** by default, and **Low** for an
edge case. Accepted issues are never closed for age. Closed issues are locked after 14 days; open a
new issue instead of commenting on a closed one.

## License

By contributing, you agree that your contributions are licensed under the license of the package you
change: the [Apache License 2.0](./LICENSE) unless the package's own license says otherwise.
