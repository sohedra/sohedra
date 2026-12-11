# @sohedra/primitives-core

The state and decisions behind Sohedra's primitives, shared by every platform package. It never
touches the DOM. The platform packages depend on it, so it ships with them.

Private: it isn't published yet, and its API may change without notice.

## Tests

From the repository's root:

```sh
pnpm -F @sohedra/primitives-core test
pnpm -F @sohedra/primitives-core test:async
```

`contributing/tests.md` has every kind of test and when each runs.
