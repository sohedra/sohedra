// FilterInputModality: whether a filter input shows its focus ring. It shows while the input has
// focus, until the keyboard highlights an item; a keyboard opening starts with it, and each opening
// starts from the input that opened it.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	FilterInputModality,
	type FilterInputModalityProps,
} from "../../../src/foundation/filter/index.js";
import { root } from "../../kit/kit-effects.svelte.js";

/** The props as the test changes them. */
type Props = { -readonly [K in keyof FilterInputModalityProps]: FilterInputModalityProps[K] };

function setup(initial: Partial<Props> = {}) {
	const props = $state<Props>({
		open: true,
		openedByKeyboard: false,
		hasHighlight: false,
		...initial,
	});
	const modality = new FilterInputModality(() => props);
	root(() => modality.connect());
	flushSync();
	return { modality, props };
}

describe("FilterInputModality", () => {
	it("shows the ring while focused, until the keyboard highlights an item", () => {
		const { modality, props } = setup();
		expect(modality.highlighted).toBe(false);
		modality.focused();
		expect(modality.highlighted).toBe(true);

		props.hasHighlight = true;
		expect(modality.highlighted).toBe(true);
		modality.keyDown();
		expect(modality.highlighted).toBe(false);

		modality.pointer();
		expect(modality.highlighted).toBe(true);
		modality.blurred();
		expect(modality.highlighted).toBe(false);
	});

	it("starts a keyboard opening with the ring", () => {
		const { modality, props } = setup({ open: false });
		props.open = true;
		props.openedByKeyboard = true;
		flushSync();

		expect(modality.highlighted).toBe(true);
		props.hasHighlight = true;
		expect(modality.highlighted).toBe(false);
	});

	it("starts each pointer opening from the pointer, after keyboard use in the last one", () => {
		const { modality, props } = setup({ hasHighlight: true });
		modality.focused();
		modality.keyDown();
		expect(modality.highlighted).toBe(false);
		props.open = false;
		flushSync();

		props.open = true;
		flushSync();

		expect(modality.highlighted).toBe(true);
	});
});
