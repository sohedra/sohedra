export function doubled(start: number): { readonly value: number; add(): void } {
	let count = $state(start);
	const value = $derived(count * 2);
	return {
		get value() {
			return value;
		},
		add() {
			count++;
		},
	};
}
