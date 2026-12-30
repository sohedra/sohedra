import { fireEvent, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	longPress,
	rightClick,
	tap,
} from "../../kit/kit-context-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** Taps what covers the page while the menu is open. */
const tapOutside = () => userEvent.tap(byId("portal").children[0]!);

describe("ContextMenu.Root on a phone", () => {
	it("closes as an item is tapped, and takes the screen reader in and back", async () => {
		const { log, phone } = await drawPhone();
		await longPress();
		await later();
		expect(phone.moves).toEqual(["reader:text"]);
		await tap("Copy");
		await later();
		expect([isShown("popup"), log]).toEqual([
			false,
			["open trigger-press", "Copy", "close item-press"],
		]);
	});

	it("stays open for a setting, and as its submenu opens, whose item closes both", async () => {
		const { log } = await drawPhone();
		await longPress();
		await tap("Pin");
		expect([isShown("popup"), classesOf("Pin").includes("ui-checked")]).toEqual([true, true]);
		await tap("Share");
		await tap("Mail");
		await later();
		expect([isShown("popup"), isShown("Share popup")]).toEqual([false, false]);
		expect(log.slice(1)).toEqual(["Mail", "close item-press"]);
	});

	it("covers the page, and closes on a tap there, but not on one right after it opened", async () => {
		const { log } = await drawPhone();
		await fireEvent(byId("photo"), "touchstart");
		await later(500);
		await tapOutside();
		await later(499);
		expect(isShown("popup")).toBe(true);
		await later(1);
		await tapOutside();
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["open trigger-press", "close outside-press"]]);
	});

	it("closes on a tap on the app's backdrop", async () => {
		const { log } = await drawPhone({ hasBackdrop: true });
		await longPress();
		await later(500);
		await tap("backdrop");
		await later();
		expect(log.at(-1)).toBe("close outside-press");
	});

	it("closes on Back, its submenu first", async () => {
		await drawPhone();
		await longPress();
		await tap("Share");
		await goBack("Share popup");
		await later();
		expect([isShown("popup"), isShown("Share popup")]).toEqual([true, false]);
		await goBack();
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("stays closed, or open, when the app refuses", async () => {
		let refuses = true;
		const { log } = await drawPhone({
			onOpenChange: (_open, details) => {
				if (refuses) {
					details.cancel();
				}
			},
		});
		await longPress();
		expect([isShown("popup"), log]).toEqual([false, ["open trigger-press"]]);
		refuses = false;
		await longPress();
		refuses = true;
		await goBack();
		await later();
		expect([isShown("popup"), log.at(-1)]).toEqual([true, "close escape-key"]);
	});
});

describe("ContextMenu.Root under the app's control", () => {
	it("follows the app's `open`, and says when it has opened and closed", async () => {
		const onOpenChangeComplete = vi.fn();
		const { log, rerender } = await drawPhone({ open: false, onOpenChangeComplete });
		await rerender({ open: true });
		await later();
		expect(isShown("popup")).toBe(true);
		await rerender({ open: false });
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
		expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]]);
	});

	it("closes through close(), and keeps a popup for unmount()", async () => {
		const { log, api } = await drawPhone({
			onOpenChange: (open, details) => {
				if (!open) {
					details.preventUnmountOnClose();
				}
			},
		});
		await longPress();
		api.root.close();
		await later();
		expect([isShown("popup"), log.at(-1)]).toEqual([true, "close imperative-action"]);
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("keeps its popup on the page with `keepMounted`, hidden while it is closed", async () => {
		await drawPhone({ keepMounted: true });
		expect(isShown("popup")).toBe(false);
		await longPress();
		const popup = byId("popup");
		await goBack();
		await later();
		expect(popup.parent).toHaveStyle({ display: "none" });
		await longPress();
		expect(byId("popup")).toBe(popup);
	});
});

describe("ContextMenu.Root on a desktop", () => {
	it("has the keys once a right click opened it, and gives the focus back", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.focus(byId("save"));
		await rightClick();
		await later();
		expect(desktop.focused).toBe("popup");
		await desktop.press("ArrowDown");
		expect([desktop.focused, classesOf("Copy").includes("ui-highlighted")]).toEqual(["Copy", true]);
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), log]).toEqual([
			false,
			["open trigger-press", "Copy", "close item-press"],
		]);
		expect(desktop.focused).toBe("save");
	});

	it("closes on Escape, its submenu first", async () => {
		const { desktop } = await drawDesktop();
		await rightClick();
		await later();
		await desktop.press("End");
		await desktop.press("ArrowRight");
		await later();
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), isShown("Share popup")]).toEqual([true, false]);
		await desktop.press("Escape");
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("takes a click on an item, with one press and once", async () => {
		const { log, desktop } = await drawDesktop();
		await rightClick();
		await later();
		await desktop.click(byId("Copy"));
		await later();
		expect(log).toEqual(["open trigger-press", "Copy", "close item-press"]);
	});

	it("runs its transitions for a right click, and skips them for Escape", async () => {
		const { desktop } = await drawDesktop();
		await rightClick();
		expect(classesOf("popup").join()).not.toContain("ui-instant");
		await later();
		startTransitions();
		await desktop.press("Escape");
		expect(classesOf("popup")).toEqual(
			expect.arrayContaining(["ui-ending-style", "ui-instant-dismiss"]),
		);
	});
});
