import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { setLocale } from "../../../src/index.js";
import { byId, stopsIn } from "../../kit/kit-screen.js";
import MeterPage from "./fixtures/meter-page.svelte";

const draw = (props: ComponentProps<typeof MeterPage>) => render(MeterPage, { props });
/** What the user sees of the value, and what a screen reader says of it. */
const reading = () => [
	byId("indicator").style("width"),
	byId("value").text,
	byId("root").attribute("accessibility-value"),
];

describe("Meter", () => {
	afterEach(() => setLocale({}));

	it("shows its value as a part of its range, and follows both", async () => {
		const { rerender } = await draw({ value: 40 });
		expect(reading()).toEqual(["40%", "40%", "40%"]);
		await rerender({ value: 62.5 });
		expect(reading()).toEqual(["62.5%", "63%", "63%"]);
		await rerender({ value: 30, min: 20, max: 60 });
		expect(reading()).toEqual(["25%", "25%", "25%"]);
	});

	it.each([
		["over its range", { value: 150 }, "100%"],
		["under its range", { value: -10 }, "0%"],
		["in a range of nothing", { value: 5, min: 5, max: 5 }, "0%"],
		["that is no number", { value: Number.NaN }, "0%"],
	])("stays in its bounds with a value %s", async (_name, props, expected) => {
		await draw(props);
		expect(reading()).toEqual([expected, expected, expected]);
	});

	it("shows the value itself with a `format`, in its bounds", async () => {
		const { rerender } = await draw({ value: 5, max: 20, format: { minimumFractionDigits: 1 } });
		expect(reading()).toEqual(["25%", "5.0", "5.0"]);
		await rerender({ value: 30 });
		expect(reading()).toEqual(["100%", "20.0", "20.0"]);
	});

	it("shows it in the language of the app, or its own", async () => {
		setLocale({
			locale: "de",
			numberFormat: (locales, options) => new Intl.NumberFormat(locales, options),
		});
		const format = { minimumFractionDigits: 1 };
		const { rerender } = await draw({ value: 5, max: 20, format });
		expect(byId("value").text).toBe("5,0");
		await rerender({ locale: "en" });
		expect(byId("value").text).toBe("5.0");
	});

	it("shows what the app makes of its value", async () => {
		const { rerender } = await draw({ value: 5, max: 20, hasOwnValue: true });
		expect(byId("value").text).toBe("25% full, 5 GB");
		await rerender({ value: 10 });
		expect(byId("value").text).toBe("50% full, 10 GB");
	});
});

describe("Meter for a screen reader", () => {
	it("is one stop, by the label the app gives it, with its value once", async () => {
		await draw({ value: 40 });
		const root = byId("root");
		expect(root.attribute("accessibility-element")).toBe(true);
		expect(root.attribute("accessibility-label")).toBe("Storage");
		expect(stopsIn(byId("value"))).toEqual([]);
	});

	it("says what the app makes of the value, and follows what that reads", async () => {
		const { rerender } = await draw({ value: 150, of: "10 GB" });
		expect(byId("root").attribute("accessibility-value")).toBe("100% of 10 GB (150)");
		await rerender({ of: "20 GB" });
		expect(byId("root").attribute("accessibility-value")).toBe("100% of 20 GB (150)");
		expect(byId("value").text).toBe("100%");
	});
});
