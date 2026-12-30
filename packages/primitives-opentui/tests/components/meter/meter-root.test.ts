import { describe, expect, it } from "vitest";

import { Meter } from "../../../src/index.js";
import { drawBar } from "../../kit/kit-bar.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MeterApp from "./fixtures/meter-app.svelte";
import MeterMisplaced from "./fixtures/meter-misplaced.svelte";

describe("Meter.Root", () => {
	it.each([
		{ value: 0, bar: "....................", says: "0%" },
		{ value: 3, bar: "=...................", says: "3%" },
		{ value: 40, bar: "========............", says: "40%" },
		{ value: 100, bar: "====================", says: "100%" },
		{ value: 250, bar: "====================", says: "100%" },
		{ value: -5, bar: "....................", says: "0%" },
		{ value: Number.NaN, bar: "....................", says: "0%" },
		{ value: 5, min: 5, max: 5, bar: "....................", says: "0%" },
		{ value: 15, min: 10, max: 20, bar: "==========..........", says: "50%" },
	])("fills its track and says $says at $value", async ({ bar, says, ...root }) => {
		const meter = await drawBar(MeterApp, { root });
		expect(meter.screen().slice(0, 3)).toEqual(["Upload", bar.includes("=") ? ">" : "", says]);
		expect(meter.bar()).toBe(bar);
	});

	it("follows its value, its range and the width of the terminal", async () => {
		const { props, act, setup, bar, says } = await drawBar(MeterApp, { root: { value: 20 } });
		props.root = { value: 80 };
		await act();
		expect([bar(), says()]).toEqual(["================....", "80%"]);
		props.root = { value: 80, max: 160 };
		await act();
		expect([bar(), says()]).toEqual(["==========..........", "50%"]);
		await act(() => setup.resize(20, 10));
		expect(bar()).toBe("=====.....");
	});

	it("says its value as `format` and `locale` do, within its range", async () => {
		const format = { style: "currency", currency: "EUR" } as const;
		const root = { value: 1234.5, max: 2000, format, locale: "en" };
		const { props, act, says } = await drawBar(MeterApp, { root });
		expect(says()).toBe("€1,234.50");
		props.root = { ...root, locale: "de" };
		await act();
		expect(says()).toMatch(/^1\.234,50\s€$/);
		props.root = { ...root, value: 3000 };
		await act();
		expect(says()).toBe("€2,000.00");
	});
});

describe("Meter's parts", () => {
	it("say the value in the app's own words, given the raw one", async () => {
		const { props, act, says } = await drawBar(MeterApp, { root: { value: 250 }, asks: true });
		expect(says()).toBe("100%=250");
		props.root = { value: 30 };
		await act();
		expect(says()).toBe("30%=30");
	});

	it("fill from the right for a language read that way", async () => {
		const { props, act, bar } = await drawBar(MeterApp, { root: { value: 40 }, direction: "rtl" });
		expect(bar()).toBe("............========");
		props.direction = "ltr";
		await act();
		expect(bar()).toBe("========............");
	});

	it.each(["Track", "Indicator", "Value", "Label"] as const)(
		"throw for a %s outside a Root",
		async (name) => {
			await expect(drawScreen(MeterMisplaced, { part: Meter[name] })).rejects.toThrow(
				`Sohedra: <Meter.${name}> must be placed within <Meter.Root>.`,
			);
		},
	);
});
