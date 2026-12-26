# @sohedra/primitives-opentui

The primitives in the terminal, on OpenTUI. `docs/components.md` lists the ones it has so far. It
also exports the terminal's key map, which turns a key into the move core's stores read.
`playgrounds/opentui` runs them in a terminal.

Private: it isn't published yet, and its API may change without notice.

## Tests

From the repository's root:

```sh
pnpm -F @sohedra/primitives-opentui test
pnpm -F @sohedra/primitives-opentui test:async
```

`CONTRIBUTING.md` § Tests has the commands, and `packages/primitives-core/ARCHITECTURE.md` § Tests
every kind of test.
