import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, isShown } from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectWithControls from "./fixtures/select-with-controls.svelte";

holdTimers();

/** The open select on a desktop, with the focus on one of the controls in its popup. */
async function drawOn(control: string, hasSearch = false) {
	const log: string[] = [];
	await render(SelectWithControls, {
		systemInfo: { platform: "macOS" },
		props: { log, hasSearch },
	});
	const desktop = startDesktop();
	await later();
	await desktop.focus(byId(control));
	return { log, desktop };
}

describe("A key that a control in a select's popup uses", () => {
	it.each([
		{ control: "amount", key: "ArrowDown", told: ["amount 4"], focused: "amount" },
		{ control: "price", key: "ArrowDown", told: ["price 4"], focused: "price" },
		{ control: "ripe", key: "ArrowDown", told: ["state green"], focused: "green" },
		{ control: "new", key: "End", told: [], focused: "old" },
	])("goes no further: $key on $control", async ({ control, key, told, focused }) => {
		const { log, desktop } = await drawOn(control);
		await desktop.press(key);
		expect(log).toEqual(told);
		expect(desktop.focused).toBe(focused);
	});

	it.each(["7", "a"])("goes no further: %s in a number field", async (key) => {
		const { desktop } = await drawOn("amount");
		await desktop.press(key);
		await later();
		expect(desktop.focused).toBe("amount");
	});

	it("goes no further: a letter for the search field of an open select in the popup", async () => {
		const { log, desktop } = await drawOn("sort", true);
		await desktop.press("Enter");
		await desktop.press("a");
		await later();
		expect(log).toEqual(["sort open trigger-press"]);
		expect([desktop.focused, byId("sort search").text]).toEqual(["sort search", "a"]);
	});

	it.each([
		{ control: "sort", told: "sort open list-navigation", focused: "Name" },
		{ control: "menu", told: "menu open list-navigation", focused: "Copy" },
		{ control: "combobox", told: "combobox open list-navigation", focused: "combobox" },
	])("opens the popup of $control and leaves it open", async ({ control, told, focused }) => {
		const { log, desktop } = await drawOn(control);
		await desktop.press("ArrowDown");
		await later();
		expect(log).toEqual([told]);
		expect(desktop.focused).toBe(focused);
	});
});

describe("Escape on the trigger of a select in a select's popup", () => {
	it("closes the inner select, then the outer one", async () => {
		const { log, desktop } = await drawOn("sort");
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("sort"));
		log.length = 0;
		await desktop.press("Escape");
		await later();
		expect(log).toEqual(["sort close escape-key"]);
		expect([isShown("popup"), desktop.focused]).toEqual([true, "sort"]);
		await desktop.press("Escape");
		expect(log).toEqual(["sort close escape-key", "fruit close escape-key"]);
	});

	it("closes the inner one alone before its search field has the focus", async () => {
		const { log, desktop } = await drawOn("sort", true);
		await desktop.press("Enter");
		expect(desktop.focused).toBe("sort");
		await desktop.press("Escape");
		await later();
		expect(log).toEqual(["sort open trigger-press", "sort close escape-key"]);
	});
});
