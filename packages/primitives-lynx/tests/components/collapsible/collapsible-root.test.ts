import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type { CollapsibleRootChangeEventDetails } from "../../../src/index.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	isShown,
	layOutContent,
	tap,
} from "../../kit/kit-collapsible.js";
import CollapsibleOwnParts from "./fixtures/collapsible-own-parts.svelte";

const cancels = (_open: boolean, details: CollapsibleRootChangeEventDetails) => details.cancel();

describe("Collapsible", () => {
	it("opens and closes with a tap, and tells the app why", async () => {
		const { log } = await drawPhone();
		expect(isShown("panel")).toBe(false);
		await tap("trigger");
		expect([isShown("panel"), byId("state").text]).toEqual([true, "open"]);
		await tap("trigger");
		expect([isShown("panel"), byId("state").text]).toEqual([false, "closed"]);
		expect(log).toEqual(["open trigger-press", "close trigger-press"]);
	});

	it("is open at first with `defaultOpen`", async () => {
		await drawPhone({ defaultOpen: true });
		expect(isShown("panel")).toBe(true);
		await tap("trigger");
		expect(isShown("panel")).toBe(false);
	});

	it("follows the app's `open`, which it doesn't tell it of", async () => {
		const { rerender, log } = await drawPhone({ open: true });
		await rerender({ open: false });
		expect(isShown("panel")).toBe(false);
		await rerender({ open: true });
		expect([isShown("panel"), log]).toEqual([true, []]);
	});

	it.each([
		["cancels the change", { onOpenChange: cancels }],
		["keeps its own `open`", { appliesOpen: false }],
	])("stays as it is when the app %s", async (_name, props) => {
		const { log, rerender } = await drawPhone({ open: false, ...props });
		await tap("trigger");
		expect(isShown("panel")).toBe(false);
		await rerender({ open: true });
		await tap("trigger");
		expect([isShown("panel"), log]).toEqual([true, ["open trigger-press", "close trigger-press"]]);
		expect(classesOf("trigger")).toContain("ui-panel-open");
	});

	it.each([
		["root", { disabled: true }],
		["trigger", { trigger: { disabled: true } }],
	])("ignores taps while its %s is disabled, but not the app", async (_name, props) => {
		const { log, rerender } = await drawPhone(props);
		await tap("trigger");
		expect([isShown("panel"), log]).toEqual([false, []]);
		expect(classesOf("trigger")).toContain("ui-disabled");
		expect(byId("trigger").attribute("accessibility-traits")).toBe("button,disabled");
		await rerender({ open: true });
		expect(isShown("panel")).toBe(true);
	});

	it("stays disabled with a trigger that isn't itself", async () => {
		await drawPhone({ disabled: true, trigger: { disabled: false } });
		await tap("trigger");
		expect(isShown("panel")).toBe(false);
	});

	it("has the app's own button and panel, and another one in it", async () => {
		const log: string[] = [];
		await render(CollapsibleOwnParts, { props: { log } });
		await tap("trigger");
		expect([byId("trigger").text, byId("panel").tag]).toEqual(["Less", "scroll-view"]);
		await tap("inner-trigger");
		expect(byId("inner-panel").text).toBe("12 Hill Street");
		await tap("inner-trigger");
		expect([isShown("inner-panel"), isShown("panel")]).toEqual([false, true]);
		await layOutContent();
		await tap("trigger");
		expect([byId("trigger").text, isShown("panel")]).toEqual(["More", false]);
		expect(log).toEqual(["details", "details"]);
	});
});

describe("Collapsible on a desktop", () => {
	it.each(["Enter", " "])("opens and closes with %j, and keeps the focus", async (key) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press(key);
		await desktop.press(key, { repeat: true });
		expect([isShown("panel"), log]).toEqual([true, ["open trigger-press"]]);
		await desktop.press(key);
		expect([isShown("panel"), desktop.focused]).toEqual([false, "trigger"]);
	});

	it("opens with a click", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		expect([isShown("panel"), log]).toEqual([true, ["open trigger-press"]]);
	});

	it.each([
		["the root", { disabled: true }],
		["the trigger", { trigger: { disabled: true } }],
	])("takes no focus and no click while %s is disabled", async (_name, props) => {
		const { log, desktop } = await drawDesktop(props);
		expect(desktop.focused).toBeNull();
		await desktop.click(byId("trigger"));
		expect([isShown("panel"), log]).toEqual([false, []]);
	});
});
