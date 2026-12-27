# Contributing

Thanks for helping with Sohedra. It's early: nothing is published yet, and most APIs can still
change.

Found a bug? [Open an issue](https://github.com/sohedra/sohedra/issues) with a way to reproduce it.
Until there are packages to install, that means a branch in your fork that changes a playground to
show the problem.

Questions and ideas go to [Discussions](https://github.com/sohedra/sohedra/discussions). Please
report security problems [privately](https://github.com/sohedra/.github/blob/main/SECURITY.md).
Everyone here follows the
[Code of Conduct](https://github.com/sohedra/.github/blob/main/CODE_OF_CONDUCT.md).

You can send fixes, tests and docs straight away. For a new component, a new package or a change to
a public API, let's talk in an issue first, so you don't spend a weekend on something that doesn't
fit.

## Setup

You need Node.js and pnpm, in the versions `package.json` names under `devEngines`.

```sh
pnpm install
pnpm -F @sohedra/playground-web dev        # the web components, in a browser
pnpm -F @sohedra/playground-opentui dev    # the terminal components (needs Bun)
```

## What's where

- `packages/primitives-core`: the state and behavior of each component, shared by all platforms
- `packages/primitives-web`, `primitives-lynx`, `primitives-opentui`: the components on each
  platform
- `packages/binding-lynx`, `binding-opentui`: what lets Svelte render to Lynx and to the terminal
- `modules/`: packages for any Lynx app, with or without Svelte
- `playgrounds/`: apps to try it all in

`primitives-core` also runs where there is no browser, so it can't use the DOM.

## Before you open a pull request

```sh
pnpm lint
pnpm format:check
pnpm check
pnpm build
pnpm test
```

`pnpm lint:fix` and `pnpm format` fix most complaints. The full test run takes a while. You can test
one package, or part of one:

```sh
pnpm -F @sohedra/primitives-web test select
```

The web tests need a browser the first time:

```sh
pnpm -F @sohedra/primitives-web exec playwright install chromium webkit
```

CI only runs Chromium. If you touched focus, keyboard or layout code on the web, please run
`pnpm -F @sohedra/primitives-web test:webkit` too. For changes to Lynx, try them on a phone or a
simulator and say which one you used.

## Pull requests

Keep each one to a single change. If it changes behavior, add a test that fails without it.

In the description, say what was wrong and how you checked the fix. Add a screenshot or a short
video if something looks different.

We squash pull requests, so the title becomes the commit message. Use the
[Conventional Commits](https://www.conventionalcommits.org) style:

```text
fix(slider): keep the thumb inside the track
feat(lynx): support nested scroll views
```

## License

Your contribution is licensed under the license of the package you change. That's
[Apache 2.0](./LICENSE), unless the package has its own.
