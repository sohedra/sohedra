# Terminal playground

Two Svelte apps in the terminal, on OpenTUI through `@sohedra/svelte-opentui`. `primitives` runs
`@sohedra/primitives-opentui`: a demo of each component, by the mouse or from the keyboard alone.
`tour` runs the binding alone: a list to fill in, highlighted code, a timeline, a dialog in a
portal. The package is private and never published.

```sh
pnpm -F @sohedra/playground-opentui dev         # primitives, on Bun; Ctrl+C ends it
pnpm -F @sohedra/playground-opentui dev tour    # the tour
pnpm -F @sohedra/playground-opentui check       # svelte-check
pnpm -F @sohedra/playground-opentui test        # both on OpenTUI's test renderer, in Vitest
```

`dev` runs on [Bun](https://bun.sh), whose resolver finds the `.ts` file behind the primitives'
`.js` import paths; Node.js doesn't.
