import { fireEvent, render, userEvent } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import {
	byId,
	classesOf,
	cover,
	goBack,
	highlighted,
	isShown,
	overlayOf,
	popups,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuInAnother from "./fixtures/menu-in-another.svelte";
import MenuInPanel from "./fixtures/menu-in-panel.svelte";
import MenuInToolbar from "./fixtures/menu-in-toolbar.svelte";

holdTimers();

/** The menu in an open panel over a page. */
async function drawInPanel(
	props: Partial<ComponentProps<typeof MenuInPanel>> = {},
	platform: "Android" | "iOS" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(MenuInPanel, { systemInfo: { platform }, props: { log, ...props } });
	await tap("panel-trigger");
	return { log, ...page };
}

const panels = [
	{ panel: "popover", isPanelModal: false },
	{ panel: "popover", isPanelModal: true },
	{ panel: "dialog", isPanelModal: true },
] as const;

describe("Menu in a panel", () => {
	it.each(panels)(
		"leaves the $panel open once an item is pressed, a submenu's too (modal: $isPanelModal)",
		async (props) => {
			await drawInPanel(props);
			await tap("trigger");
			await tap("New");
			await later();
			expect([popups(), isShown("panel")]).toEqual([[], true]);
			await tap("trigger");
			await tap("Recent");
			await tap("notes");
			await later();
			expect([popups(), isShown("panel")]).toEqual([[], true]);
		},
	);

	it.each(panels)(
		"closes alone on Back, then the $panel does (modal: $isPanelModal)",
		async (props) => {
			await drawInPanel(props);
			await tap("trigger");
			await goBack();
			await later();
			expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
			await goBack("panel");
			await later();
			expect(isShown("panel")).toBe(false);
		},
	);

	it("closes one level for one swipe back on iOS, which asks several times", async () => {
		await drawInPanel({}, "iOS");
		await tap("trigger");
		await tap("Recent");
		const overlay = overlayOf("Recent popup");
		await Promise.all([1, 2, 3].map(() => fireEvent(overlay, "onRequestClose")));
		await later();
		expect([popups(), isShown("panel")]).toEqual([["popup"], true]);
	});

	it("closes one level for each Escape", async () => {
		await drawInPanel({}, "macOS");
		const desktop = startDesktop();
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		const seen: unknown[] = [];
		for (let i = 0; i < 3; i++) {
			await desktop.press("Escape");
			await later();
			seen.push([popups(), isShown("panel")]);
		}
		expect(seen).toEqual([
			[["popup"], true],
			[[], true],
			[[], false],
		]);
	});

	it("closes alone on a tap outside it", async () => {
		await drawInPanel();
		await tap("trigger");
		await tapOutside();
		await later();
		expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
		await tap("save");
		await later();
		expect(isShown("panel")).toBe(false);
	});

	it("closes with the popover on a tap outside both, when it isn't modal", async () => {
		await drawInPanel({ modal: false });
		await tap("trigger");
		expect(cover()).toBeUndefined();
		await tap("save");
		await later();
		expect([isShown("popup"), isShown("panel")]).toEqual([false, false]);
	});

	it("on the page closes alone too, with its trigger in the popover", async () => {
		await drawInPanel({ isMenuOutside: true });
		for (const close of [() => tap("New"), tapOutside]) {
			await tap("trigger");
			await close();
			await later();
			expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
		}
	});

	it("leaves Back to the popover once the app took the open menu away", async () => {
		const { rerender } = await drawInPanel();
		await tap("trigger");
		await rerender({ hasMenu: false });
		expect(isShown("popup")).toBe(false);
		await goBack("panel");
		await later();
		expect(isShown("panel")).toBe(false);
	});

	it("leads the screen reader back to its trigger, still in the dialog", async () => {
		await drawInPanel({ panel: "dialog" });
		const phone = startPhone();
		await later();
		await phone.tap(byId("trigger"));
		await later();
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBe(true);
		phone.moves.length = 0;
		await phone.tap(byId("New"));
		await later();
		expect(phone.moves).toEqual(["reader:trigger"]);
		expect(byId("panel").attribute("accessibility-exclusive-focus")).toBe(true);
	});
});

describe.each(["submenu", "context menu"] as const)("A menu of its own in a %s", (around) => {
	it("opens below its trigger, in its middle, and covers the page", async () => {
		await render(MenuInAnother, { props: { around } });
		await tap("trigger");
		expect(classesOf("positioner")).toEqual(
			expect.arrayContaining(["ui-side-bottom", "ui-align-center"]),
		);
		expect(classesOf("popup")).not.toContain("ui-nested");
		expect(cover()).toBeDefined();
	});
});

describe("Menu in a toolbar", () => {
	async function draw() {
		const log: string[] = [];
		await render(MenuInToolbar, { systemInfo: { platform: "macOS" }, props: { log } });
		const desktop = startDesktop();
		await desktop.focus(byId("bold"));
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("trigger");
		return { log, desktop };
	}

	it("opens on a tap, and an item is pressed", async () => {
		const log: string[] = [];
		await render(MenuInToolbar, { props: { log } });
		await userEvent.tap(byId("trigger"));
		await tap("Center");
		expect([log, isShown("popup")]).toEqual([["Center"], false]);
	});

	it("keeps the arrows, Home and End for its items while it is open", async () => {
		const { log, desktop } = await draw();
		await desktop.press("ArrowDown");
		await later();
		expect(highlighted()).toEqual(["Left"]);
		await desktop.press("End");
		expect([highlighted(), desktop.focused]).toEqual([["Right"], "Right"]);
		await desktop.press("Home");
		expect([highlighted(), desktop.focused]).toEqual([["Left"], "Left"]);
		await desktop.press("Enter");
		await later();
		expect([log, desktop.focused]).toEqual([["Left"], "trigger"]);
	});

	it("goes on to the toolbar's next button with an arrow while it is closed", async () => {
		const { desktop } = await draw();
		await desktop.press("ArrowRight");
		expect([desktop.focused, isShown("popup")]).toEqual(["link", false]);
	});
});
