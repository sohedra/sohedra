# @sohedra/primitives-opentui

The primitives in the terminal, on OpenTUI. So far Popover, Switch and Tabs, and the terminal's key
map, which turns a key into the move core's stores read. `playgrounds/opentui` runs them in a
terminal.

Private: it isn't published yet, and its API may change without notice.

## Tests

From the repository's root:

```sh
pnpm -F @sohedra/primitives-opentui test
pnpm -F @sohedra/primitives-opentui test:async
```

`contributing/tests.md` has every kind of test and when each runs.
