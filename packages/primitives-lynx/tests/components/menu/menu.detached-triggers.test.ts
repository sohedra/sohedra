import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, classesOf, highlighted, isShown, tap } from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuDetached, { type DetachedMenuApi } from "./fixtures/menu-detached.svelte";

holdTimers();

async function draw(
	props: Partial<ComponentProps<typeof MenuDetached>> = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const api: DetachedMenuApi = {};
	const page = await render(MenuDetached, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<DetachedMenuApi>, ...page };
}
const file = () => byId("file").text;
const openTriggers = () =>
	["notes", "plan"].filter((id) => classesOf(id).includes("ui-popup-open"));

describe("Triggers away from their menu", () => {
	it("open the one menu with their own payload, and only the one used looks open", async () => {
		await draw();
		await tap("plan");
		expect([file(), openTriggers()]).toEqual(["plan.md", ["plan"]]);
		await tap("Open");
		await later();
		await tap("notes");
		expect([file(), openTriggers()]).toEqual(["notes.md", ["notes"]]);
	});

	it("move the open menu from one to the other, and close it with a second tap", async () => {
		const { log } = await draw();
		await tap("notes");
		await tap("plan");
		await later();
		expect([isShown("popup"), file(), openTriggers()]).toEqual([true, "plan.md", ["plan"]]);
		await tap("plan");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open notes", "open plan", "close trigger-press plan"]);
	});

	it("get the focus back, each for its own opening", async () => {
		await draw({}, "macOS");
		const desktop = startDesktop();
		for (const id of ["notes", "plan"]) {
			await desktop.focus(byId(id));
			await desktop.press("ArrowDown");
			await later();
			expect([highlighted(), desktop.focused]).toEqual([["Open"], "Open"]);
			await desktop.press("Escape");
			await later();
			expect(desktop.focused).toBe(id);
		}
	});

	it("leave the menu open when the one held down goes before the button is released", async () => {
		const { rerender } = await draw({}, "macOS");
		const desktop = startDesktop();
		await desktop.hold(byId("plan"));
		await later(400);
		await rerender({ files: ["notes"] });
		await desktop.release(byId("page"));
		expect(isShown("popup")).toBe(true);
	});

	it("leave typing to the one that the menu is open at", async () => {
		await draw({}, "macOS");
		const desktop = startDesktop();
		await desktop.click(byId("notes"));
		await later();
		await desktop.focus(byId("plan"));
		await desktop.type("o");
		expect(highlighted()).toEqual([]);
		await desktop.focus(byId("notes"));
		await desktop.type("o");
		expect(highlighted()).toEqual(["Open"]);
	});

	it("say in the viewport that a key opened the menu", async () => {
		await draw({}, "macOS");
		const desktop = startDesktop();
		await desktop.focus(byId("notes"));
		await desktop.press("Enter");
		expect(classesOf("viewport")).toContain("ui-instant-click");
	});

	it("do nothing while there is no menu, and open it once it comes", async () => {
		const { api, rerender } = await draw({ hasMenu: false });
		await tap("notes");
		api.handle.open("notes");
		expect([isShown("popup"), api.handle.isOpen]).toEqual([false, false]);
		await rerender({ hasMenu: true });
		await later();
		expect(isShown("popup")).toBe(false);
		await tap("notes");
		expect([file(), api.handle.isOpen]).toEqual(["notes.md", true]);
	});

	it("open nothing while they are off themselves", async () => {
		await draw({ isPlanOff: true });
		await tap("plan");
		expect(isShown("popup")).toBe(false);
		await tap("notes");
		expect(isShown("popup")).toBe(true);
	});

	it("are off with the menu they open", async () => {
		await draw({ disabled: true });
		await tap("plan");
		expect(isShown("popup")).toBe(false);
		expect(classesOf("plan")).toContain("ui-disabled");
	});
});

describe("A menu's handle", () => {
	it("opens the menu at a trigger, says so, and closes it", async () => {
		const { log, api } = await draw();
		await tap("other");
		expect([file(), openTriggers(), api.handle.isOpen]).toEqual(["plan.md", ["plan"], true]);
		api.handle.close();
		await later();
		expect([isShown("popup"), api.handle.isOpen]).toEqual([false, false]);
		expect(log).toEqual(["open plan", "close imperative-action plan"]);
	});

	it("closes with the menu that the app takes away", async () => {
		const { api, rerender } = await draw();
		await tap("notes");
		await rerender({ hasMenu: false });
		await later();
		expect([isShown("popup"), api.handle.isOpen, openTriggers()]).toEqual([false, false, []]);
	});
});

describe("Menu with the app's `triggerId`", () => {
	it("belongs to that trigger, and moves to another one with it", async () => {
		const { rerender } = await draw({ open: true, triggerId: "notes" });
		expect([file(), openTriggers()]).toEqual(["notes.md", ["notes"]]);
		await rerender({ triggerId: "plan" });
		await later();
		expect([file(), openTriggers()]).toEqual(["plan.md", ["plan"]]);
	});

	it("starts open at the trigger of `defaultTriggerId`", async () => {
		await draw({ defaultOpen: true, defaultTriggerId: "plan" });
		expect([file(), openTriggers()]).toEqual(["plan.md", ["plan"]]);
	});
});
