// MeterStore: its range defaults, the value clamped and placed in the range, the formatted value
// through the platform's locale service, and `aria-valuetext` from `getAriaValueText`.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { MeterStore, type MeterStoreProps } from "../../../src/components/meter/index.js";
import type { NumberFormatOptions } from "../../../src/foundation/kernel/index.js";
import { root, track } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakePlatform } from "../../kit/kit-fake-platform.js";

type MutableProps = { -readonly [K in keyof MeterStoreProps]: MeterStoreProps[K] };

const DEFAULTS: MutableProps = {
	value: 0,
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
	return { platform: createFakePlatform({ locale: { numberFormat } }), numberFormat };
}

/** The store as Meter.Root builds it, its props as `$state`. */
function setup(
	initial: Partial<MutableProps>,
	platform: FakePlatform = formattingPlatform().platform,
) {
	const props = $state<MutableProps>({ ...DEFAULTS, ...initial });
	const store = new MeterStore(() => props, { platform, labelId: "meter-label" });
	return { props, store };
}

describe("MeterStore", () => {
	it("formats the percentage through the platform's locale service by default", () => {
		const { platform, numberFormat } = formattingPlatform();
		const { store } = setup({ value: 30, locale: "de-DE" }, platform);
		expect(store.formattedValue).toBe("de-DE|percent|0.3");
		expect(store.ariaValueText).toBe("de-DE|percent|0.3");
		expect(numberFormat).toHaveBeenCalledWith("de-DE", { style: "percent" });
	});

	it("formats the clamped value with `format`", () => {
		const { store } = setup({ value: 150, format: { style: "currency" } });
		expect(store.clampedValue).toBe(100);
		expect(store.percentageValue).toBe(100);
		expect(store.formattedValue).toBe("undefined|currency|100");
	});

	it("follows the value and range", () => {
		const { props, store } = setup({ value: 20, min: 10, max: 30 });
		expect(store.percentageValue).toBe(50);
		props.value = Number.NaN;
		expect(store.clampedValue).toBe(10);
		expect(store.percentageValue).toBe(0);
	});

	it("speaks getAriaValueText's text, given the formatted and raw value", () => {
		const getAriaValueText = vi.fn((formatted: string, value: number) => `${value}: ${formatted}`);
		const { store } = setup({ value: 150, getAriaValueText });
		expect(store.ariaValueText).toBe("150: undefined|percent|1");
	});

	it("asks the platform nothing but its formatter", () => {
		const { store } = setup({ value: 1 }, createFakePlatform());
		expect(store.min).toBe(0);
		expect(store.max).toBe(100);
		expect(() => store.formattedValue).toThrow("locale.numberFormat");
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

	it("has no state of its own for its parts", () => {
		const { store } = setup({ value: 30 });
		expect(store.state).toEqual({});
	});
	it("names its reserved label id until connected, and no label once connected without one", () => {
		const { store } = setup({ value: 30 });
		expect(store.labelId.current).toBe("meter-label");

		root(() => store.connect());
		flushSync();

		expect(store.labelId.current).toBeUndefined();
	});
});
