// SliderThumbStore: disabled with its slider or on its own, its state, and its index.
import { describe, expect, it } from "vitest";

import { SliderThumbStore } from "../../../src/components/slider/slider-thumb-store.svelte.js";
import { OrderedItems } from "../../../src/foundation/collection/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

function setup(initial: { slider?: boolean; thumb?: boolean; values?: number[] } = {}) {
	const props: { thumb: boolean | undefined; index?: number } = $state({ thumb: initial.thumb });
	// The slider fields the thumb reads.
	const slider = $state({
		disabled: initial.slider ?? false,
		min: 0,
		max: 200,
		active: -1,
		lastUsedThumbIndex: -1,
		values: initial.values ?? [50],
		thumbs: new OrderedItems({ order: createFakePlatform().order }),
		get state() {
			return { disabled: this.disabled, orientation: "horizontal", values: [50] };
		},
	});
	const thumb = () =>
		new SliderThumbStore(() => ({ disabled: props.thumb, index: props.index }), {
			slider: slider as never,
			defaultInputId: "thumb-input",
		});
	return { props, slider, thumb: thumb(), thumb2: thumb };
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

	it("takes the `index` prop in a range, else its place in render order; a single thumb is 0", () => {
		const { props, thumb, thumb2 } = setup({ values: [20, 60] });
		const second = thumb2();
		expect(thumb.index).toBe(0);
		expect(second.index).toBe(1);
		props.index = 1;
		expect(thumb.index).toBe(1);
		const single = setup({ values: [50] });
		single.props.index = 3;
		expect(single.thumb.index).toBe(0);
	});

	it("knows its value, and where that is in the range", () => {
		const { slider, thumb } = setup({ values: [50] });
		expect(thumb.value).toBe(50);
		expect(thumb.percent).toBe(25);
		slider.values = [150];
		expect(thumb.percent).toBe(75);
	});

	it("is on top while it is active, and in a range over the others once it was used", () => {
		const { slider, thumb, thumb2 } = setup({ values: [20, 60] });
		const second = thumb2();
		expect(second.zIndex).toBeUndefined();
		slider.lastUsedThumbIndex = 1;
		expect([thumb.zIndex, second.zIndex]).toEqual([undefined, 1]);
		slider.active = 0;
		expect([thumb.zIndex, second.zIndex]).toEqual([2, 1]);
		const single = setup();
		single.slider.lastUsedThumbIndex = 0;
		expect(single.thumb.zIndex).toBeUndefined();
		single.slider.active = 0;
		expect(single.thumb.zIndex).toBe(1);
	});
});
