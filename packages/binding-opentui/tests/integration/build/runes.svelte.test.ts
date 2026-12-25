import { expect, it } from "vitest";

it("a test whose name holds `.svelte.` can use runes", () => {
	let count = $state(1);
	const double = $derived(count * 2);
	count = 2;
	expect(double).toBe(4);
});
