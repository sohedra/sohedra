import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import {
	byId,
	drawInPanel,
	goBack,
	highlighted,
	isShown,
	overlayOf,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectInToolbar from "./fixtures/select-in-toolbar.svelte";
import SelectOpensDialog from "./fixtures/select-opens-dialog.svelte";

holdTimers();

const panels = [
	{ panel: "popover", isPanelModal: false },
	{ panel: "popover", isPanelModal: true },
	{ panel: "dialog", isPanelModal: true },
] as const;

describe("Select in a panel", () => {
	it.each(panels)(
		"leaves the $panel open once an item is taken (modal: $isPanelModal)",
		async (props) => {
			await drawInPanel(props);
			await tap("trigger");
			await tap("Green");
			await later();
			expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
			expect(byId("value").text).toBe("Green");
		},
	);

	it("leaves the popover open once an item of a select that isn't modal is taken", async () => {
		await drawInPanel({ modal: false });
		await tap("trigger");
		await tap("Green");
		await later();
		expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
	});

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

	it("closes alone for one swipe back on iOS, which asks several times", async () => {
		await drawInPanel({}, "iOS");
		await tap("trigger");
		const overlay = overlayOf("popup");
		await Promise.all([1, 2, 3].map(() => fireEvent(overlay, "onRequestClose")));
		await later();
		expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
	});

	it("leaves Back to the popover once the app took the open select away", async () => {
		const { rerender } = await drawInPanel();
		await tap("trigger");
		await rerender({ hasSelect: false });
		expect(isShown("popup")).toBe(false);
		await goBack("panel");
		await later();
		expect(isShown("panel")).toBe(false);
	});

	it("closes alone on Escape", async () => {
		await drawInPanel({}, "macOS");
		const desktop = startDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
	});

	it("closes alone on a tap outside it", async () => {
		await drawInPanel();
		await tap("trigger");
		await tapOutside();
		await later();
		expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
	});

	it("lets one tap outside close the popover after it was used twice", async () => {
		await drawInPanel();
		for (const color of ["Green", "Blue"]) {
			await tap("trigger");
			await tap(color);
			await later();
		}
		await tap("save");
		await later();
		expect(isShown("panel")).toBe(false);
	});

	it("leaves the next tap outside to the popover, though the popup keeps its taps to itself", async () => {
		await drawInPanel({ popup: { oncatchtap: () => {} } });
		await tap("trigger");
		await tap("Green");
		await later();
		expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
		await tap("save");
		await later();
		expect(isShown("panel")).toBe(false);
	});

	it("is drawn in an overlay of its own, beside the panel's", async () => {
		await drawInPanel();
		await tap("trigger");
		const [own, around] = [overlayOf("popup"), overlayOf("panel")];
		expect(own).not.toBe(around);
		expect(own.parent).toBe(around.parent);
	});

	it("gives the focus back to the button that opened it", async () => {
		await drawInPanel({ hasOpener: true }, "macOS");
		const desktop = startDesktop();
		await later();
		await desktop.focus(byId("opener"));
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), isShown("panel")]).toEqual([false, true]);
		expect(desktop.focused).toBe("opener");
	});

	it("leads the screen reader back to its trigger, still in the panel", async () => {
		await drawInPanel({ panel: "dialog" });
		const phone = startPhone();
		await later();
		await phone.tap(byId("trigger"));
		await later();
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBe(true);
		phone.moves.length = 0;
		await phone.tap(byId("Green"));
		await later();
		expect(phone.moves).toEqual(["reader:trigger"]);
		expect(byId("panel").attribute("accessibility-exclusive-focus")).toBe(true);
	});
});

describe("Select under a dialog that its item opened", () => {
	it("stays open on Back, which closes the dialog alone", async () => {
		await render(SelectOpensDialog, { props: { multiple: true } });
		await tap("trigger");
		await tap("Other…");
		await later();
		await goBack("dialog");
		await later();
		expect([isShown("popup"), isShown("dialog")]).toEqual([true, false]);
		await goBack();
		await later();
		expect(isShown("popup")).toBe(false);
	});
});

describe("Select in a toolbar", () => {
	async function draw(isOff = false) {
		await render(SelectInToolbar, { systemInfo: { platform: "macOS" }, props: { isOff } });
		const desktop = startDesktop();
		await desktop.focus(byId("bold"));
		await desktop.press("ArrowRight");
		return desktop;
	}

	it("opens on a tap and chooses", async () => {
		await render(SelectInToolbar);
		await tap("trigger");
		await tap("Sans");
		await later();
		expect(byId("value").text).toBe("Sans");
		expect(isShown("popup")).toBe(false);
	});

	it("keeps the arrows, Home and End for its items while it is open", async () => {
		const desktop = await draw();
		expect(desktop.focused).toBe("trigger");
		await desktop.press("ArrowDown");
		await later();
		expect(highlighted()).toEqual(["Serif"]);
		await desktop.press("End");
		expect([highlighted(), desktop.focused]).toEqual([["Mono"], "Mono"]);
		await desktop.press("Home");
		expect([highlighted(), desktop.focused]).toEqual([["Serif"], "Serif"]);
		await desktop.press("Enter");
		await later();
		expect(byId("value").text).toBe("Serif");
		expect(desktop.focused).toBe("trigger");
	});

	it("goes on to the toolbar's next button with an arrow while it is closed", async () => {
		const desktop = await draw();
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("link");
		expect(isShown("popup")).toBe(false);
	});

	it("takes the focus but doesn't open while it is off, from its label too", async () => {
		const desktop = await draw(true);
		expect(desktop.focused).toBe("trigger");
		await desktop.focus(byId("bold"));
		await desktop.click(byId("label"));
		expect(desktop.focused).toBe("trigger");
		for (const key of ["Enter", " ", "ArrowDown"]) {
			await desktop.press(key);
		}
		await tap("trigger");
		expect(isShown("popup")).toBe(false);
	});
});
