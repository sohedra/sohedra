// SliderThumbStore: disabled with its slider or on its own, and its state.
import { describe, expect, it } from "vitest";

import { SliderThumbStore } from "../../../src/components/slider/slider-thumb-store.svelte.js";

function setup(initial: { slider?: boolean; thumb?: boolean } = {}) {
	const props = $state({ thumb: initial.thumb });
	// The slider fields the thumb reads.
	const slider = $state({
		disabled: initial.slider ?? false,
		get state() {
			return { disabled: this.disabled, orientation: "horizontal", values: [50] };
		},
	});
	const thumb = new SliderThumbStore(() => ({ disabled: props.thumb }), {
		slider: slider as never,
		defaultInputId: "thumb-input",
	});
	return { props, slider, thumb };
}

describe("SliderThumbStore", () => {
	it("is disabled with its slider, even when its own `disabled` is false", () => {
		const { slider, thumb } = setup({ slider: true, thumb: false });
		expect(thumb.disabled).toBe(true);
		expect(thumb.state.disabled).toBe(true);
		slider.disabled = false;
		expect(thumb.disabled).toBe(false);
	});

	it("is disabled on its own, with the slider's state otherwise", () => {
		const { props, thumb } = setup({ thumb: true });
		expect(thumb.disabled).toBe(true);
		expect(thumb.state).toMatchObject({ disabled: true, orientation: "horizontal" });
		props.thumb = undefined;
		expect(thumb.disabled).toBe(false);
	});
});
