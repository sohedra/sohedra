import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { setLocale } from "../../../src/index.js";
import { byId, classesOf, stopsIn } from "../../kit/kit-screen.js";
import ProgressPage from "./fixtures/progress-page.svelte";

const draw = (props: ComponentProps<typeof ProgressPage>) => render(ProgressPage, { props });
/** What the user sees of the value, and what a screen reader says of it. */
const reading = () => [
	byId("indicator").style("width"),
	byId("value").text,
	byId("root").attribute("accessibility-value"),
];
/** The status that every part has a class for. */
function status() {
	const [first, ...others] = ["root", "label", "value", "track", "indicator"].map((id) =>
		classesOf(id).find((name) => name.startsWith("ui-")),
	);
	expect(others).toEqual(others.map(() => first));
	return first;
}

describe("Progress", () => {
	afterEach(() => setLocale({}));

	it("goes from an unknown value to its end, and every part with it", async () => {
		const { rerender } = await draw({ value: null, max: 40 });
		expect([status(), reading()]).toEqual(["ui-indeterminate", [undefined, "", undefined]]);
		await rerender({ value: 10 });
		expect([status(), reading()]).toEqual(["ui-progressing", ["25%", "25%", "25%"]]);
		await rerender({ value: 40 });
		expect([status(), reading()]).toEqual(["ui-complete", ["100%", "100%", "100%"]]);
		await rerender({ value: null });
		expect([status(), reading()]).toEqual(["ui-indeterminate", [undefined, "", undefined]]);
	});

	it.each([
		["over its range", { value: 150 }, "ui-complete", "100%"],
		["under its range", { value: 10, min: 20 }, "ui-progressing", "0%"],
		["in a range of nothing", { value: 5, min: 5, max: 5 }, "ui-complete", "0%"],
	])("stays in its bounds with a value %s", async (_name, props, expected, percent) => {
		await draw(props);
		expect([status(), reading()]).toEqual([expected, [percent, percent, percent]]);
	});

	it.each([Number.NaN, Number.POSITIVE_INFINITY])("knows no progress at %s", async (value) => {
		await draw({ value });
		expect([status(), reading()]).toEqual(["ui-indeterminate", [undefined, "", undefined]]);
	});

	it("shows the value itself with a `format`, in its bounds and in the app's language", async () => {
		const format = { minimumFractionDigits: 1 };
		const { rerender } = await draw({ value: 30, min: 0, max: 20, format });
		expect(reading()).toEqual(["100%", "20.0", "20.0"]);
		setLocale({
			locale: "de",
			numberFormat: (locales, options) => new Intl.NumberFormat(locales, options),
		});
		await rerender({ value: 5 });
		expect(byId("value").text).toBe("5,0");
		await rerender({ locale: "en" });
		expect(byId("value").text).toBe("5.0");
	});

	it("shows what the app makes of its value", async () => {
		const { rerender } = await draw({ value: 10, max: 40, hasOwnValue: true });
		expect(byId("value").text).toBe("25%, 10, progressing");
		await rerender({ value: null });
		expect(byId("value").text).toBe("indeterminate, , indeterminate");
	});
});

describe("Progress for a screen reader", () => {
	it("is one stop, a progress bar by the label the app gives it, with its value once", async () => {
		await draw({ value: 40 });
		const root = byId("root");
		expect(root.attribute("accessibility-element")).toBe(true);
		expect(root.attribute("accessibility-role-description")).toBe("progressbar");
		expect(root.attribute("accessibility-label")).toBe("Upload");
		expect(stopsIn(byId("value"))).toEqual([]);
	});

	it("says what the app makes of the value, also of an unknown one", async () => {
		const { rerender } = await draw({ value: 40, of: "a.zip" });
		expect(byId("root").attribute("accessibility-value")).toBe("40% of a.zip (40)");
		await rerender({ of: "b.zip" });
		expect(byId("root").attribute("accessibility-value")).toBe("40% of b.zip (40)");
		await rerender({ value: null });
		expect(byId("root").attribute("accessibility-value")).toBe("some of b.zip (null)");
	});
});
