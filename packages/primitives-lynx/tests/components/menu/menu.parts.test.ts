import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { startDesktop } from "../../kit/kit-focus.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppEntry } from "./fixtures/menu-entries.svelte";
import MenuOwnParts from "./fixtures/menu-own-parts.svelte";
import { FILE_AND_MORE } from "./fixtures/menu-page.svelte";

holdTimers();

const SECTION: readonly AppEntry[] = [
	{ kind: "section", name: "Edit", entries: [{ name: "Copy" }] },
];

describe("Menu's parts", () => {
	it("say whether the menu is open", async () => {
		await drawPhone({ hasBackdrop: true });
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
		await tap("trigger");
		expect(classesOf("trigger")).toEqual(expect.arrayContaining(["ui-popup-open", "ui-pressed"]));
		const inPopup = ["backdrop", "positioner", "popup", "arrow"];
		expect(inPopup.filter((id) => classesOf(id).includes("ui-open"))).toEqual(inPopup);
		startTransitions();
		await tapOutside();
		expect(inPopup.filter((id) => classesOf(id).includes("ui-closed"))).toEqual(inPopup);
		expect(inPopup.filter((id) => classesOf(id).includes("ui-open"))).toEqual([]);
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
	});

	it("say that a submenu is one, and not the menu around it", async () => {
		await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		const nested = ["positioner", "popup", "Recent positioner", "Recent popup"].filter((id) =>
			classesOf(id).includes("ui-nested"),
		);
		expect(nested).toEqual(["Recent positioner", "Recent popup"]);
	});

	it("give the app's snippets their state, which follows a tap", async () => {
		await render(MenuOwnParts);
		expect(byId("trigger").text).toContain("▼");
		await tap("trigger");
		expect(byId("trigger").text).toContain("▲");
		expect(byId("Wrap").text).toBe("Wrap off");
		await tap("Wrap");
		expect(byId("Wrap").text).toBe("Wrap on");
	});

	it.each(["Android", "macOS"] as const)(
		"let a button in the trigger hear its press once on %s",
		async (platform) => {
			const log: string[] = [];
			await render(MenuOwnParts, { systemInfo: { platform }, props: { log } });
			if (platform === "Android") {
				await tap("help");
			} else {
				await startDesktop().click(byId("help"));
			}
			await later();
			expect([log, isShown("popup")]).toEqual([["help"], true]);
		},
	);

	it("are an item on the app's own element, which the keys and a tap reach", async () => {
		const log: string[] = [];
		await render(MenuOwnParts, { systemInfo: { platform: "macOS" }, props: { log } });
		const desktop = startDesktop();
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("own row");
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("own button");
		await desktop.press("Enter");
		expect(log).toEqual(["Send"]);
		await desktop.click(byId("own row"));
		expect(log).toEqual(["Send", "Copy"]);
		expect(isShown("popup")).toBe(false);
	});

	it("have a line between sections, across the menu, which takes no focus", async () => {
		await drawPhone({ defaultOpen: true, entries: SECTION });
		const line = byId("Edit line");
		expect(classesOf("Edit line")).toContain("ui-orientation-horizontal");
		expect(line.attribute("focusable")).toBeUndefined();
		expect(line.attribute("accessibility-traits")).toBeUndefined();
	});

	it("run the app's own handlers beside the menu's", async () => {
		const heard: string[] = [];
		const hears = (name: string) => () => void heard.push(name);
		await drawPhone({
			trigger: { onlayoutchange: hears("trigger") },
			positioner: { onlayoutchange: hears("positioner") },
			popup: { ontransitionend: hears("popup") },
			list: { onscroll: hears("scroll") },
		});
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await fireEvent.layout(byId("trigger"), { left: 20, top: 100, width: 160, height: 48 });
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 160, height: 200 });
		await fireEvent(byId("list"), "scroll");
		startTransitions();
		await goBack();
		await fireEvent(byId("popup"), "transitionend");
		expect(heard).toEqual(["trigger", "positioner", "scroll", "popup"]);
		expect(isShown("popup")).toBe(false);
	});

	it("tell the app as the focus and the mouse come to them, and as they leave", async () => {
		const heard: string[] = [];
		const hears = (name: string) => ({
			onfocus: () => void heard.push(`${name} focus`),
			onblur: () => void heard.push(`${name} blur`),
			onmouseenter: () => void heard.push(`${name} enter`),
			onmouseleave: () => void heard.push(`${name} leave`),
		});
		const { desktop } = await drawDesktop({
			trigger: hears("trigger"),
			popup: hears("popup"),
			parts: { item: hears("item") },
		});
		await desktop.press("Enter");
		await desktop.hover(byId("New"));
		await desktop.hover(null);
		await later();
		expect(heard).toEqual([
			"trigger focus",
			"trigger blur",
			"item focus",
			"popup enter",
			"item enter",
			"item leave",
			"popup leave",
			"item blur",
			"popup focus",
		]);
	});

	it("give the trigger the app's id", async () => {
		const { rerender } = await drawPhone({ trigger: { id: "file" } });
		expect(byId("trigger").attribute("id")).toBe("file");
		await rerender({ trigger: { id: "own" } });
		expect(byId("trigger").attribute("id")).toBe("own");
		await tap("trigger");
		expect(classesOf("trigger")).toContain("ui-popup-open");
	});
});

describe("Menu on the page's first frame", () => {
	it("is there closed, and opens once the app runs", async () => {
		const frames: boolean[] = [];
		await drawPhone({
			trigger: {
				// Runs as the app's code starts, before it has changed the first frame.
				[createAttachmentKey()]: () => {
					queueMicrotask(() => frames.push(isShown("popup")));
				},
			},
		});
		expect(frames).toEqual([false]);
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
	});
});
