// ProgressStore: indeterminate without a finite value, the status as the value moves, the value
// clamped and formatted through the platform's locale service, and `aria-valuetext`.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ProgressStore, type ProgressStoreProps } from "../../../src/components/progress/index.js";
import type { NumberFormatOptions } from "../../../src/foundation/kernel/index.js";
import { root, track } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakePlatform } from "../../kit/kit-fake-platform.js";

type MutableProps = { -readonly [K in keyof ProgressStoreProps]: ProgressStoreProps[K] };

const DEFAULTS: MutableProps = {
	value: null,
	min: undefined,
	max: undefined,
	format: undefined,
	locale: undefined,
	getAriaValueText: undefined,
};

/** A platform whose formatter writes the locale, options and value it was given. */
function formattingPlatform() {
	const numberFormat = vi.fn((locales: unknown, options?: NumberFormatOptions) => ({
		format: (value: number) => `${String(locales)}|${options?.style ?? "-"}|${value}`,
		formatToParts: () => [],
	}));
	return createFakePlatform({ locale: { numberFormat } });
}

/** The store as Progress.Root builds it, its props as `$state`. */
function setup(initial: Partial<MutableProps>, platform: FakePlatform = formattingPlatform()) {
	const props = $state<MutableProps>({ ...DEFAULTS, ...initial });
	const store = new ProgressStore(() => props, { platform, labelId: "progress-label" });
	return { props, store };
}

describe("ProgressStore", () => {
	it("is indeterminate for null and non-finite values, without asking for a formatter", () => {
		const { props, store } = setup({ value: null }, createFakePlatform());
		for (const value of [null, Number.NaN, Number.POSITIVE_INFINITY]) {
			props.value = value;
			expect(store.status).toBe("indeterminate");
			expect(store.clampedValue).toBeNull();
			expect(store.percentageValue).toBeNull();
			expect(store.formattedValue).toBe("");
			expect(store.ariaValueText).toBe("indeterminate progress");
			expect(store.displayedValue).toBeNull();
			expect(store.formattedValueArgument).toBe("indeterminate");
		}
	});

	it("moves from progressing to complete at max, clamping past it", () => {
		const { props, store } = setup({ value: 20, max: 40 });
		expect(store.state).toEqual({ status: "progressing" });
		expect(store.formattedValue).toBe("undefined|percent|0.5");
		props.value = 45;
		expect(store.state).toEqual({ status: "complete" });
		expect(store.clampedValue).toBe(40);
		expect(store.percentageValue).toBe(100);
	});

	it("formats the clamped value with `format` and the locale", () => {
		const { store } = setup({
			value: 10,
			min: 20,
			max: 40,
			format: { style: "currency" },
			locale: "de",
		});
		expect(store.formattedValue).toBe("de|currency|20");
		expect(store.displayedValue).toBe("de|currency|20");
	});

	it("speaks getAriaValueText's text in every status", () => {
		const getAriaValueText = vi.fn((formatted: string, value: number | null) =>
			value === null ? "waiting" : `${formatted} done`,
		);
		const { props, store } = setup({ value: 30, getAriaValueText });
		expect(store.ariaValueText).toBe("undefined|percent|0.3 done");
		props.value = null;
		expect(store.ariaValueText).toBe("waiting");
		expect(getAriaValueText).toHaveBeenLastCalledWith("", null);
	});

	it("calls getAriaValueText again when state it reads changes, as a render would", () => {
		let unit = $state("GB");
		const { store } = setup({
			value: 5,
			getAriaValueText: (formatted: string) => `${formatted} ${unit}`,
		});
		track(() => store.ariaValueText);
		expect(store.ariaValueText).toBe("undefined|percent|0.05 GB");
		unit = "TB";
		expect(store.ariaValueText).toBe("undefined|percent|0.05 TB");
	});

	it("defaults its range to 0–100 and shows the formatted value once determinate", () => {
		const { props, store } = setup({ value: null });
		expect(store.min).toBe(0);
		expect(store.max).toBe(100);
		props.value = 100;
		expect(store.status).toBe("complete");
		expect(store.displayedValue).toBe("undefined|percent|1");
		expect(store.formattedValueArgument).toBe("undefined|percent|1");
	});
	it("names its reserved label id until connected, and no label once connected without one", () => {
		const { store } = setup({ value: 30 });
		expect(store.labelId.current).toBe("progress-label");

		root(() => store.connect());
		flushSync();

		expect(store.labelId.current).toBeUndefined();
	});
});
