# Terminal playground

A Svelte app in the terminal that runs `@sohedra/primitives-opentui` on OpenTUI, through
`@sohedra/svelte-opentui`: Tabs, which a click, the arrows and Enter or Space drive. It is private
and never published.

```sh
pnpm -F @sohedra/playground-opentui dev     # the app, on Bun; Ctrl+C ends it
pnpm -F @sohedra/playground-opentui check   # svelte-check
pnpm -F @sohedra/playground-opentui test    # the app on OpenTUI's test renderer, in Vitest
```

`dev` runs on [Bun](https://bun.sh), whose resolver finds the `.ts` file behind the primitives'
`.js` import paths; Node.js doesn't.
