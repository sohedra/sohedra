# @sohedra/primitives-lynx

Headless, accessible Svelte components for iOS and Android apps, built on
[Lynx](https://lynxjs.org). They need `@sohedra/svelte-lynx`, which lets Svelte render to Lynx.

It isn't published yet, and its API can change at any time.

```sh
pnpm -F @sohedra/primitives-lynx test
pnpm -F @sohedra/primitives-lynx test:async    # with Svelte's async mode on
```

The tests run on a fake Lynx in Node.js, so they don't replace trying a change on a phone.
