# @sohedra/primitives-lynx

Headless, accessible components for Svelte on Lynx, over the stores of `@sohedra/primitives-core`,
for native iOS and Android apps built with `@sohedra/svelte-lynx`. So far it holds Popover, Switch,
Tabs and DirectionProvider.

Private: it isn't published yet, and its API may change without notice.

## Tests

From the repository's root:

```sh
pnpm -F @sohedra/primitives-lynx test
pnpm -F @sohedra/primitives-lynx test:async
```

They run on the binding's fake Lynx, both of its threads in Node. `CONTRIBUTING.md` § Tests has the
commands, and `packages/primitives-core/ARCHITECTURE.md` § Tests every kind of test.
