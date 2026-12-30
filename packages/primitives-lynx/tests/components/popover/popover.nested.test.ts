import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import {
	byId,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	overlayOf,
	tap,
	tapOutside,
} from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import PopoverAround from "./fixtures/popover-around.svelte";

holdTimers();

/** The page with both popovers open. */
async function drawBoth(platform: "Android" | "iOS" = "Android", props = {}) {
	const page = await drawPhone({ hasNested: true, ...props }, platform);
	await tap("trigger");
	await tap("help-trigger");
	await later();
	return page;
}
const both = () => [isShown("popup"), isShown("help")];

describe("A popover in a popover", () => {
	it("leaves both open for a tap in it", async () => {
		await drawBoth();
		await tap("help-text");
		await later();
		expect(both()).toEqual([true, true]);
	});

	it("closes alone for a tap in the one around it", async () => {
		await drawBoth();
		await tap("title");
		await later();
		expect(both()).toEqual([true, false]);
	});

	it("closes alone for a tap on its own backdrop", async () => {
		await drawBoth();
		await tap("help-backdrop");
		await later();
		expect(both()).toEqual([true, false]);
	});

	it("closes with the one around it for a tap on the page", async () => {
		const { log } = await drawBoth();
		await tapOutside();
		await later();
		expect(both()).toEqual([false, false]);
		expect(log).toContain("help false");
	});

	it.each(["help", "popup"])(
		"closes first on Back, whichever layer heard it: %s",
		async (layer) => {
			await drawBoth();
			const overlay = overlayOf(layer);
			await fireEvent(overlay, "requestclose");
			await later();
			expect(both()).toEqual([true, false]);
			await goBack();
			await later();
			expect(both()).toEqual([false, false]);
		},
	);

	it("leaves the next Back to the one around it, though its popup stays on the page", async () => {
		await drawBoth("Android", { keepsNested: true });
		await goBack("help");
		await later();
		expect(isShown("popup")).toBe(true);
		// The layer on top hears it still.
		await goBack("help");
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("closes alone for one swipe back on iOS, which asks several times", async () => {
		await drawBoth("iOS");
		const overlay = overlayOf("help");
		await Promise.all([1, 2, 3].map(() => fireEvent(overlay, "onRequestClose")));
		await later();
		expect(both()).toEqual([true, false]);
	});

	it("closes one for each Escape, and the focus goes back a step at a time", async () => {
		const { desktop } = await drawDesktop({ hasNested: true });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("help-trigger"));
		await desktop.press("Enter");
		await later();
		expect([both(), desktop.focused]).toEqual([[true, true], "help"]);
		await desktop.press("Escape");
		await later();
		expect([both(), desktop.focused]).toEqual([[true, false], "help-trigger"]);
		await desktop.press("Escape");
		await later();
		expect([both(), desktop.focused]).toEqual([[false, false], "trigger"]);
	});

	it("holds the screen reader too while the one around it does", async () => {
		await drawBoth("Android", { modal: true });
		expect(byId("help").attribute("accessibility-exclusive-focus")).toBe(true);
	});

	it("gives the screen reader back to its trigger, in the popup that stays", async () => {
		const { phone } = await drawBoth();
		phone.moves.length = 0;
		await goBack("help");
		await later();
		expect(phone.moves).toEqual(["reader:help-trigger"]);
	});
});

describe("Popover in a dialog", () => {
	it("closes alone on Back and for a tap in the dialog, which stays", async () => {
		await render(PopoverAround);
		startPhone();
		await tap("dialog-trigger");
		for (const close of [() => goBack(), () => tap("dialog")]) {
			await tap("trigger");
			expect(isShown("popup")).toBe(true);
			await close();
			await later();
			expect([isShown("popup"), isShown("dialog")]).toEqual([false, true]);
		}
	});

	it("closes alone on Escape, and the focus stays in the dialog", async () => {
		await render(PopoverAround, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.click(byId("dialog-trigger"));
		await later();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), isShown("dialog"), desktop.focused]).toEqual([
			false,
			true,
			"trigger",
		]);
	});
});

describe("A popover with a select and a menu in it", () => {
	it("stays open as an option and an item are taken", async () => {
		await render(PopoverAround, { props: { hasControls: true } });
		startPhone();
		await tap("trigger");
		await tap("role");
		await tap("Editor");
		await later();
		await tap("more");
		await tap("Remove");
		await later();
		expect([isShown("popup"), byId("role").text]).toEqual([true, "Editor"]);
	});

	it("leaves an Escape to the one that is open, and a slider its arrows", async () => {
		await render(PopoverAround, {
			systemInfo: { platform: "macOS" },
			props: { hasControls: true },
		});
		const desktop = startDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("role"));
		await later();
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), isShown("roles"), desktop.focused]).toEqual([true, false, "role"]);
		await desktop.focus(byId("days"));
		await desktop.press("ArrowRight");
		expect([isShown("popup"), byId("days-value").text]).toEqual([true, "8"]);
	});
});
