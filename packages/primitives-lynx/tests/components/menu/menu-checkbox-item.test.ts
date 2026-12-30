import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	checked,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	type MenuPageProps,
	tap,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuBound, { type BoundMenuApi } from "./fixtures/menu-bound.svelte";
import type { AppEntry } from "./fixtures/menu-entries.svelte";

holdTimers();

const WRAP: readonly AppEntry[] = [{ kind: "setting", name: "Wrap" }];
const drawOpen = (props: MenuPageProps = {}) =>
	drawPhone({ defaultOpen: true, entries: WRAP, ...props });

describe("Menu.CheckboxItem", () => {
	it("is ticked and unticked with a tap, and leaves the menu open", async () => {
		const { log } = await drawOpen();
		expect([checked(), isShown("Wrap check")]).toEqual([[], false]);
		expect(classesOf("Wrap")).toContain("ui-unchecked");
		await tap("Wrap");
		expect([checked(), isShown("Wrap check")]).toEqual([["Wrap"], true]);
		expect(classesOf("Wrap")).not.toContain("ui-unchecked");
		await tap("Wrap");
		await later();
		expect([checked(), isShown("Wrap check")]).toEqual([[], false]);
		expect(log).toEqual(["opened", "Wrap true item-press", "Wrap false item-press"]);
	});

	it.each(["Enter", " "])("is ticked once with %j", async (key) => {
		const { log, desktop } = await drawDesktop({ entries: WRAP });
		await desktop.press("ArrowDown");
		await desktop.press(key);
		expect(checked()).toEqual(["Wrap"]);
		expect(log.filter((entry) => entry.startsWith("Wrap"))).toEqual(["Wrap true item-press"]);
		await desktop.press(key);
		expect(checked()).toEqual([]);
	});

	it("closes the menu too with `closeOnClick`", async () => {
		const { log } = await drawOpen({ parts: { setting: { closeOnClick: true } } });
		await tap("Wrap");
		expect(log).toEqual(["opened", "Wrap true item-press", "close item-press", "closed"]);
	});

	it("is ticked from the start with `defaultChecked`", async () => {
		await drawOpen({ parts: { setting: { defaultChecked: true } } });
		expect(checked()).toEqual(["Wrap"]);
	});

	it("follows the app's `checked`, and stays with it", async () => {
		const { rerender } = await drawOpen({ parts: { setting: { checked: true } } });
		expect(checked()).toEqual(["Wrap"]);
		await rerender({ parts: { setting: { checked: false } } });
		expect(checked()).toEqual([]);
	});

	it("stays as it is when the app refuses the change", async () => {
		const { log } = await drawOpen({
			parts: { setting: { onCheckedChange: (_checked, details) => details.cancel() } },
		});
		await tap("Wrap");
		expect(checked()).toEqual([]);
		expect(log).toEqual(["opened", "Wrap true item-press"]);
	});

	it("stays as it is once the app's handler stops the press", async () => {
		const { log } = await drawOpen({
			parts: { setting: { ontap: (event) => event.preventSohedraHandler() } },
		});
		await tap("Wrap");
		expect([checked(), log]).toEqual([[], ["opened"]]);
	});

	it("does nothing while it is off, but the keys come to it", async () => {
		const { log, desktop } = await drawDesktop({
			entries: [{ name: "New" }, { kind: "setting", name: "Wrap", disabled: true }],
		});
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("Wrap");
		await desktop.press(" ");
		await desktop.press("Enter");
		await desktop.click(byId("Wrap"));
		expect([checked(), log]).toEqual([[], ["open trigger-press", "opened"]]);
	});

	it("writes the app's bound value, which it shows again in the menu that opens anew", async () => {
		const api: BoundMenuApi = {};
		await render(MenuBound, { props: { api } });
		await tap("trigger");
		await tap("Wrap");
		expect(byId("state").text).toBe("wrapped, Ada");
		await goBack();
		await later();
		await tap("trigger");
		expect(classesOf("Wrap")).toContain("ui-checked");
		api.setWrap?.(false);
		await later();
		expect(classesOf("Wrap")).toContain("ui-unchecked");
	});

	it("shows what the app keeps, whatever is tapped", async () => {
		await render(MenuBound, { props: { isLocked: true } });
		await tap("trigger");
		await tap("Wrap");
		await tap("Grace");
		expect(byId("state").text).toBe("cut off, Ada");
		expect(classesOf("Wrap")).toContain("ui-unchecked");
		expect(classesOf("Grace")).toContain("ui-unchecked");
	});
});

describe("Menu.CheckboxItemIndicator", () => {
	it("is one element with `keepMounted`, which says whether it is ticked", async () => {
		await drawOpen({ parts: { check: { keepMounted: true } } });
		const check = byId("Wrap check");
		expect(classesOf("Wrap check")).toContain("ui-unchecked");
		await tap("Wrap");
		await later();
		expect(byId("Wrap check")).toBe(check);
		expect(classesOf("Wrap check")).toContain("ui-checked");
	});

	it("stays until its transition out has ended", async () => {
		await drawOpen({ parts: { setting: { defaultChecked: true } } });
		startTransitions();
		await tap("Wrap");
		await later();
		expect(classesOf("Wrap check")).toEqual(
			expect.arrayContaining(["ui-ending-style", "ui-unchecked"]),
		);
		await fireEvent(byId("Wrap check"), "transitionend");
		expect(isShown("Wrap check")).toBe(false);
	});

	it("says that its item is off", async () => {
		await drawOpen({
			entries: [{ kind: "setting", name: "Wrap", disabled: true }],
			parts: { check: { keepMounted: true } },
		});
		expect(classesOf("Wrap check")).toContain("ui-disabled");
	});
});
