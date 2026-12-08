// A package's rune class: Svelte compiles its fields to private ones, and the `$derived` reads `this`.
export class Tally {
	count = $state(1);
	double = $derived(this.count * 2);
}
