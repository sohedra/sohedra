// A rune module, with its types: the loaders strip them before Svelte compiles it.

interface Counter {
	count: number;
}

export const counter: Counter = $state({ count: 1 });
