# @sohedra/primitives-core

The shared part of Sohedra's components: their state, and what happens when you press a key, pick an
item or close a popup. The web, Lynx and terminal packages build on it, so you won't normally use it
yourself.

It isn't published yet, and its API can change at any time.

```sh
pnpm -F @sohedra/primitives-core test
pnpm -F @sohedra/primitives-core test:async    # with Svelte's async mode on
```
