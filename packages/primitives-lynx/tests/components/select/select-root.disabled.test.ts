import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	selected,
	tap,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectTurnedOn from "./fixtures/select-turned-on.svelte";

holdTimers();

const oneOff = [
	{ value: "red", label: "Red" },
	{ value: "green", label: "Green", disabled: true },
	{ value: "blue", label: "Blue" },
];

describe("Select that is off", () => {
	it.each([
		{ how: "by itself", props: { disabled: true } },
		{ how: "by its trigger", props: { trigger: { disabled: true } } },
	])("opens on no tap, turned off $how", async ({ props }) => {
		const { log } = await drawPhone(props);
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual([]);
	});

	it.each([
		{ how: "by itself", props: { disabled: true } },
		{ how: "by its trigger", props: { trigger: { disabled: true } } },
	])("says so on its trigger, turned off $how", async ({ props }) => {
		await drawPhone(props);
		expect(classesOf("trigger")).toContain("ui-disabled");
		expect(byId("trigger").attribute("accessibility-traits")).toBe("button,disabled");
	});

	it.each([{ disabled: true }, { trigger: { disabled: true } }])(
		"takes no focus and no key on a desktop, with %o",
		async (props) => {
			const { log, desktop } = await drawDesktop(props);
			expect(byId("trigger").attribute("focusable")).toBe(false);
			expect(desktop.focused).toBeNull();
			expect(log).toEqual([]);
		},
	);

	it("opens once it is turned on", async () => {
		const { rerender } = await drawPhone({ disabled: true });
		await rerender({ disabled: false });
		expect(classesOf("trigger")).not.toContain("ui-disabled");
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
	});

	it("is on by the time an effect of the app's runs in the update that turned it on", async () => {
		const seen: string[] = [];
		const { rerender } = await render(SelectTurnedOn, { props: { seen, disabled: true } });
		await rerender({ disabled: false });
		expect(seen).toEqual(["select off, trigger off", "select on, trigger on"]);
	});

	it("takes nothing from a popup that the app holds open, and calls no handler of its items", async () => {
		const taps: unknown[] = [];
		const { log } = await drawPhone({
			disabled: true,
			open: true,
			onItemTap: (value) => void taps.push(value),
		});
		await tap("Green");
		expect(taps).toEqual([]);
		expect(selected()).toEqual([]);
		expect(log).toEqual(["opened"]);
	});
});

describe("Select with an item that is off", () => {
	it("stays open on a tap on it, which its handler doesn't hear", async () => {
		const taps: unknown[] = [];
		const { log } = await drawPhone({
			options: oneOff,
			onItemTap: (value) => void taps.push(value),
		});
		await tap("trigger");
		await tap("Green");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(taps).toEqual([]);
		expect(log).toEqual(["open trigger-press", "opened"]);
		expect(classesOf("Green")).toContain("ui-disabled");
	});

	it("lets the arrows stop on it, where Enter takes nothing", async () => {
		const { log, desktop } = await drawDesktop({ options: oneOff });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Green"]);
		expect(desktop.focused).toBe("Green");
		await desktop.press("Enter");
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open list-navigation", "opened"]);
	});
});

describe("Select that is read-only", () => {
	it("opens on a tap and says that it is read-only", async () => {
		await drawPhone({ readOnly: true, defaultValue: "green" });
		expect(classesOf("trigger")).toContain("ui-readonly");
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
		expect(highlighted()).toEqual(["Green"]);
	});

	it("keeps its value on a tap on another item, also held open by the app", async () => {
		const { log } = await drawPhone({ readOnly: true, defaultValue: "green", open: true });
		await tap("Blue");
		expect(byId("value").text).toBe("Green");
		expect(log).toEqual(["opened"]);
	});

	it("takes the focus and opens with a key, and Enter on an item takes nothing", async () => {
		const { log, desktop } = await drawDesktop({ readOnly: true });
		expect(desktop.focused).toBe("trigger");
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Green"]);
		await desktop.press("Enter");
		expect(selected()).toEqual([]);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});
});
