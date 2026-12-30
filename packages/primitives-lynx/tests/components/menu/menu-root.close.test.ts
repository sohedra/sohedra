import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	cover,
	drawDesktop,
	drawPhone,
	goBack,
	highlighted,
	isShown,
	overlayOf,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Menu closed without a press on an item", () => {
	it("closes on the phone's Back, and leads the screen reader to the trigger", async () => {
		const { log, phone } = await drawPhone();
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await goBack();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close escape-key", "closed"]);
		expect(phone.moves).toEqual(["reader:trigger"]);
	});

	it("leaves the next Back to the page, once it has closed", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		const overlay = overlayOf("popup");
		await goBack();
		await later();
		expect(overlay).not.toBeOnTheScreen();
		expect(log.filter((entry) => entry.startsWith("close "))).toEqual(["close escape-key"]);
	});

	it("closes on Escape, and gives the trigger the focus", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close escape-key", "closed"]);
		expect(desktop.focused).toBe("trigger");
	});

	it("closes on a tap outside it", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		await tapOutside();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close outside-press", "closed"]);
	});

	it("closes on a tap on the app's own backdrop", async () => {
		const { log } = await drawPhone({ hasBackdrop: true });
		await tap("trigger");
		await tap("backdrop");
		expect(log).toContain("close outside-press");
	});

	it.each(["popup", "list", "Edit line", "Edit"])("stays open for a tap on the %s", async (id) => {
		const { log } = await drawPhone({
			defaultOpen: true,
			entries: [{ kind: "section", name: "Edit", entries: [{ name: "Copy" }] }],
		});
		await tap(id);
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["opened"]]);
	});

	it("covers the whole screen while it is modal, however the phone turns", async () => {
		await drawPhone();
		await tap("trigger");
		// The longer side of a screen of 390 by 844.
		expect(cover()).toHaveStyle({ width: "844px", height: "844px", left: "0", top: "0" });
	});

	it("leaves the page to its user while it isn't modal", async () => {
		const { log } = await drawPhone({ modal: false });
		await tap("trigger");
		expect(cover()).toBeUndefined();
		expect(byId("portal").attribute("event-through")).toBe(true);
		await tap("save");
		expect(log.slice(2)).toEqual(["save", "close outside-press", "closed"]);
	});

	it("closes on a click on a text field outside it, which keeps the focus", async () => {
		const { log, desktop } = await drawDesktop({ modal: false, hasNote: true });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("note"));
		await later();
		expect(log).toEqual(["open trigger-press", "opened", "close outside-press", "closed"]);
		expect([isShown("popup"), desktop.focused]).toEqual([false, "note"]);
	});

	it("asks for such a click first, and then for the focus that went with it", async () => {
		const { log, desktop } = await drawDesktop({
			modal: false,
			hasNote: true,
			onOpenChange: (_open, details) => {
				if (details.reason === "outside-press") {
					details.cancel();
				}
			},
		});
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("note"));
		await later();
		expect(log.slice(2)).toEqual(["close outside-press", "close focus-out", "closed"]);
		expect(desktop.focused).toBe("note");
	});

	it("waits for the end of a press on a text field, which may be no click", async () => {
		const { log, desktop } = await drawDesktop({ modal: false, hasNote: true });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.hold(byId("note"));
		await later();
		expect([log.slice(2), desktop.focused]).toEqual([[], "note"]);
		// The mouse has marked text in the field.
		await desktop.release(byId("save"));
		await later();
		expect(log.slice(2)).toEqual(["close focus-out", "closed"]);
	});

	it("closes on Shift+Tab, and gives the trigger the focus before it has animated out", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("Enter");
		await later();
		startTransitions();
		await desktop.press("Tab", { shiftKey: true });
		expect(isShown("popup")).toBe(true);
		expect(log.at(-1)).toBe("close focus-out");
		expect(desktop.focused).toBe("trigger");
	});

	it("stays open with the focus in it when the app refuses a Shift+Tab", async () => {
		const { desktop } = await drawDesktop({
			onOpenChange: (open, details) => {
				if (!open) {
					details.cancel();
				}
			},
		});
		await desktop.press("Enter");
		await later();
		await desktop.press("Tab", { shiftKey: true });
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "New"]);
	});

	it.each([
		{ from: "an item", open: "key" },
		{ from: "the popup", open: "click" },
	])("closes once the focus went from $from to the next control", async ({ open }) => {
		const { log, desktop } = await drawDesktop({ modal: false });
		if (open === "key") {
			await desktop.press("Enter");
		} else {
			await desktop.click(byId("trigger"));
		}
		await later();
		await desktop.press("Tab");
		await desktop.focus(byId("save"));
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close focus-out", "closed"]);
		expect(desktop.focused).toBe("save");
	});

	it("stays open beside its trigger when that takes the focus, with no item highlighted", async () => {
		const { desktop } = await drawDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		expect(highlighted()).toEqual(["New"]);
		await desktop.focus(byId("trigger"));
		await later();
		expect([isShown("popup"), highlighted()]).toEqual([true, []]);
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["New"], "New"]);
	});

	it.each([
		{ key: "Escape", reason: "escape-key" },
		{ key: "Enter", reason: "trigger-press" },
	])("closes on $key while its trigger has the focus", async ({ key, reason }) => {
		const { log, desktop } = await drawDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press(key);
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log.slice(2)).toEqual([`close ${reason}`, "closed"]);
	});

	it("stays open when the app refuses the close", async () => {
		const { log } = await drawPhone({
			defaultOpen: true,
			onOpenChange: (_open, details) => details.cancel(),
		});
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["opened", "close outside-press"]);
	});

	it("closes through close(), which does nothing while it is closed", async () => {
		const { log, api } = await drawPhone();
		api.root.close();
		await later();
		expect(log).toEqual([]);
		await tap("trigger");
		api.root.close();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close imperative-action", "closed"]);
	});

	it("leaves a disabled one that is open alone, until the app closes it", async () => {
		const { log, desktop, rerender } = await drawDesktop({ open: true });
		await later();
		await rerender({ disabled: true });
		for (const key of ["Escape", "ArrowDown", "n"]) {
			await desktop.press(key);
		}
		await desktop.click(byId("New"));
		await desktop.click(cover()!);
		await later();
		expect([isShown("popup"), highlighted()]).toEqual([true, []]);
		expect(log).toEqual(["opened"]);
		await rerender({ open: false });
		expect(isShown("popup")).toBe(false);
	});
});
