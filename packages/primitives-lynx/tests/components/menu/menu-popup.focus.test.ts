import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import {
	byId,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuOpensDialog from "./fixtures/menu-opens-dialog.svelte";
import type { MenuPageApi } from "./fixtures/menu-page.svelte";

holdTimers();

describe("Menu's focus as it opens", () => {
	it("takes a screen reader to the first text of the popup", async () => {
		const { phone } = await drawPhone();
		await tap("trigger");
		await later();
		expect(phone.moves).toEqual(["reader:text"]);
	});

	it("goes to the popup after a click, so that the keys reach it", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		expect(desktop.focused).toBe("popup");
	});

	it("lets a screen reader out of the popup, though it is modal", async () => {
		await drawPhone({ defaultOpen: true });
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBeUndefined();
	});
});

describe("Menu's focus once it has closed", () => {
	it("takes a screen reader back to the trigger, which it used to open it", async () => {
		const { phone } = await drawPhone();
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await tap("Open");
		await later();
		expect(phone.moves).toEqual(["reader:trigger"]);
	});

	it("goes back to the trigger after a click on an item", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("Open"));
		await later();
		expect(desktop.focused).toBe("trigger");
	});

	it("goes to the element of `finalFocus`", async () => {
		const { api, desktop, rerender } = await drawDesktop();
		await rerender({ popup: { finalFocus: api.save } });
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("save");
	});

	it("goes to the element that a function gives, which is asked once", async () => {
		const api: MenuPageApi = {};
		const finalFocus = vi.fn(() => api.save);
		const { desktop } = await drawDesktop({ api, popup: { finalFocus } });
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("save");
		expect(finalFocus).toHaveBeenCalledTimes(1);
	});

	it.each([true, null])("goes to the trigger when the function gives %s", async (answer) => {
		const { desktop } = await drawDesktop({ popup: { finalFocus: () => answer } });
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("trigger");
	});

	it("moves nowhere with `finalFocus` off", async () => {
		const { phone } = await drawPhone({ popup: { finalFocus: false } });
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await tap("Open");
		await later();
		expect(phone.moves).toEqual([]);
	});

	it.each([
		{ how: "an item's tap", close: () => tap("Open") },
		{ how: "a tap outside", close: tapOutside },
		{ how: "Back", close: () => goBack() },
	])("tells `finalFocus` of a touch after $how", async ({ close }) => {
		const finalFocus = vi.fn(() => true);
		await drawPhone({ popup: { finalFocus } });
		await tap("trigger");
		await close();
		await later();
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith("touch");
	});

	it.each([
		{ how: "Escape", key: "Escape", input: "keyboard" },
		{ how: "Enter on an item", key: "Enter", input: "keyboard" },
		{ how: "a click on an item", key: null, input: "mouse" },
	])("tells `finalFocus` of the $input after $how", async ({ key, input }) => {
		const finalFocus = vi.fn(() => true);
		const { desktop } = await drawDesktop({ popup: { finalFocus } });
		await desktop.press("Enter");
		await later();
		if (key) {
			await desktop.press(key);
		} else {
			await desktop.click(byId("Open"));
		}
		await later();
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith(input);
	});

	it("tells `finalFocus` of the mouse after one press from the trigger to an item", async () => {
		const finalFocus = vi.fn(() => true);
		const { desktop } = await drawDesktop({ popup: { finalFocus } });
		await desktop.hold(byId("trigger"));
		await later(400);
		await desktop.release(byId("Open"));
		await later();
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith("mouse");
	});

	it("stays where an item's own handler moved it", async () => {
		const { desktop } = await drawDesktop({
			parts: { onItemTap: () => void desktop.focus(byId("save")) },
		});
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "save"]);
	});
});

describe("A dialog that a menu's item opened", () => {
	it("takes the screen reader in, and gives it back to the menu's trigger", async () => {
		await render(MenuOpensDialog);
		const phone = startPhone();
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await tap("Delete");
		await later();
		await later();
		expect([isShown("popup"), isShown("dialog")]).toEqual([false, true]);
		expect(phone.moves.at(-1)).toBe("reader:text");
		phone.moves.length = 0;
		await tap("no");
		await later();
		expect(isShown("dialog")).toBe(false);
		expect(phone.moves).toEqual(["reader:trigger"]);
	});

	it.each([
		{ item: "gone with the popup", keepMounted: false },
		{ item: "hidden with the popup", keepMounted: true },
	])("gives the focus back to the trigger, its item $item", async ({ keepMounted }) => {
		await render(MenuOpensDialog, {
			systemInfo: { platform: "macOS" },
			props: { keepMounted },
		});
		const desktop = startDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.press("End");
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), isShown("dialog")]).toEqual([false, true]);
		await desktop.focus(byId("why"));
		await desktop.press("Enter");
		await later();
		expect(isShown("reason")).toBe(true);
		await desktop.press("Escape");
		await later();
		expect([isShown("reason"), isShown("dialog")]).toEqual([false, true]);
		await desktop.click(byId("no"));
		await later();
		expect(desktop.focused).toBe("trigger");
	});
});
