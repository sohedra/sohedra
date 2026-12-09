// Svelte compiles a rune class's fields to private ones, and this `$derived` reads `this`.
export class Counter {
	count = $state(1);
	double = $derived(this.count * 2);
}
