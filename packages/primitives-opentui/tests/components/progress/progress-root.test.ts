import { describe, expect, it } from "vitest";

import { Progress } from "../../../src/index.js";
import { drawBar } from "../../kit/kit-bar.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ProgressApp from "./fixtures/progress-app.svelte";
import ProgressMisplaced from "./fixtures/progress-misplaced.svelte";
import ProgressStates from "./fixtures/progress-states.svelte";

describe("Progress.Root", () => {
	it.each([
		{ value: 0, bar: "....................", says: "0%" },
		{ value: 3, bar: "=...................", says: "3%" },
		{ value: 40, bar: "========............", says: "40%" },
		{ value: 250, bar: "====================", says: "100%" },
		{ value: -5, bar: "....................", says: "0%" },
		{ value: 5, min: 5, max: 5, bar: "....................", says: "0%" },
		{ value: 15, min: 10, max: 20, bar: "==========..........", says: "50%" },
	])("fills its track and says $says at $value", async ({ bar, says, ...root }) => {
		const progress = await drawBar(ProgressApp, { root });
		expect(progress.screen().slice(0, 3)).toEqual(["Upload", bar.includes("=") ? ">" : "", says]);
		expect(progress.bar()).toBe(bar);
	});

	it.each([null, Number.NaN, Number.POSITIVE_INFINITY])(
		"says nothing at %s, and leaves the indicator's place to the app",
		async (value) => {
			const indicator = { width: 5, height: 1, marginLeft: 3 };
			const { props, act, bar, says } = await drawBar(ProgressApp, { root: { value }, indicator });
			expect([bar(), says()]).toEqual(["...=====............", ""]);
			props.asks = true;
			await act();
			expect(says()).toBe(`indeterminate=${value}`);
		},
	);

	it("follows its value and the width of the terminal", async () => {
		const { props, act, setup, bar, says } = await drawBar(ProgressApp, {
			root: { value: null },
			indicator: { height: 1 },
		});
		expect([bar(), says()]).toEqual(["====================", ""]);
		props.root = { value: 80 };
		await act();
		expect([bar(), says()]).toEqual(["================....", "80%"]);
		await act(() => setup.resize(20, 10));
		expect(bar()).toBe("========..");
		props.root = { value: null };
		await act();
		expect([bar(), says()]).toEqual(["==========", ""]);
	});

	it("says its value as `format` and `locale` do, within its range", async () => {
		const format = { style: "unit", unit: "megabyte" } as const;
		const root = { value: 1234.5, max: 2000, format, locale: "en" };
		const { props, act, says } = await drawBar(ProgressApp, { root });
		expect(says()).toBe("1,234.5 MB");
		props.root = { ...root, locale: "de" };
		await act();
		expect(says()).toBe("1.234,5 MB");
		props.root = { ...root, value: 3000 };
		await act();
		expect(says()).toBe("2,000 MB");
	});
});

describe("Progress's parts", () => {
	it("are told whether it is unknown, goes on or is complete", async () => {
		const told: Record<string, string> = {};
		const { props, act } = await drawScreen(ProgressStates, { value: null, told });
		const statuses = () =>
			["Root", "Label", "Track", "Indicator", "Value"].map((part) => told[part]);
		expect(statuses()).toEqual(Array(5).fill("indeterminate"));
		props.value = 199;
		await act();
		expect(statuses()).toEqual(Array(5).fill("progressing"));
		props.value = 230;
		await act();
		expect(statuses()).toEqual(Array(5).fill("complete"));
	});

	it("fill from the right for a language read that way", async () => {
		const { props, act, bar } = await drawBar(ProgressApp, {
			root: { value: 40 },
			indicator: { height: 1 },
			direction: "rtl",
		});
		expect(bar()).toBe("............========");
		props.root = { value: null };
		await act();
		expect(bar()).toBe("====================");
	});

	it.each(["Track", "Indicator", "Value", "Label"] as const)(
		"throw for a %s outside a Root",
		async (name) => {
			await expect(drawScreen(ProgressMisplaced, { part: Progress[name] })).rejects.toThrow(
				`Sohedra: <Progress.${name}> must be placed within <Progress.Root>.`,
			);
		},
	);
});
