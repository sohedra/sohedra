# Terminal playground

Two Svelte apps for your terminal. The first shows every component. The second, the tour, uses
Svelte on OpenTUI without our components: a list, highlighted code, a timeline and a dialog.

You need [Bun](https://bun.sh).

```sh
pnpm -F @sohedra/playground-opentui dev         # the components
pnpm -F @sohedra/playground-opentui dev tour    # the tour
pnpm -F @sohedra/playground-opentui test
```

In the first, the up and down arrows pick a component, Tab goes into it and Shift+Tab comes back.
The list is bright blue while it has the focus. Press Ctrl+C to quit.
