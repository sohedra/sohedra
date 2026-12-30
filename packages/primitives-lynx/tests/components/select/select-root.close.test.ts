import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	cover,
	drawDesktop,
	drawOwned,
	drawPhone,
	goBack,
	highlighted,
	isShown,
	overlayOf,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectClosedByApp from "./fixtures/select-closed-by-app.svelte";

holdTimers();

describe("Select closed without a choice", () => {
	it("closes on the phone's Back, keeps the value and leads the screen reader to the trigger", async () => {
		const { log, phone } = await drawPhone({ defaultValue: "green" });
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await goBack();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close escape-key", "closed"]);
		expect(byId("value").text).toBe("Green");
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

	it("closes on Escape, keeps the value and gives the trigger the focus", async () => {
		const { log, desktop } = await drawDesktop({ defaultValue: "green" });
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close escape-key", "closed"]);
		expect(byId("value").text).toBe("Green");
		expect(desktop.focused).toBe("trigger");
	});

	it("closes on a tap outside it, and keeps the value", async () => {
		const { log } = await drawPhone({ defaultValue: "green" });
		await tap("trigger");
		await tapOutside();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close outside-press", "closed"]);
		expect(byId("value").text).toBe("Green");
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

	it("closes on Shift+Tab without a choice, and gives the trigger the focus", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		await desktop.press("Tab", { shiftKey: true });
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close focus-out", "closed"]);
		expect(desktop.focused).toBe("trigger");
	});

	it("closes without a choice once Tab has moved the focus to the next control", async () => {
		const { log, desktop } = await drawDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.press("Tab");
		await desktop.focus(byId("save"));
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close focus-out", "closed"]);
		expect(desktop.focused).toBe("save");
	});

	it("gives the trigger the focus on Shift+Tab before the popup has animated out", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await later();
		startTransitions();
		await desktop.press("Tab", { shiftKey: true });
		expect(isShown("popup")).toBe(true);
		expect(desktop.focused).toBe("trigger");
	});

	it("stays open beside its trigger when that takes the focus, with no item highlighted", async () => {
		const { desktop } = await drawDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		expect(highlighted()).toEqual(["Red"]);
		await desktop.focus(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(true);
		expect(highlighted()).toEqual([]);
		expect(desktop.focused).toBe("trigger");
	});

	it("closes on Escape while its trigger has the focus", async () => {
		const { desktop } = await drawDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("Escape");
		expect(isShown("popup")).toBe(false);
	});
});

describe("Select closed by the app as it opens", () => {
	it("opens on a tap although an effect of the app's called close()", async () => {
		const { rerender } = await render(SelectClosedByApp);
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(true);
		await rerender({ account: "work" });
		expect(isShown("popup")).toBe(false);
	});

	it.each([
		{ when: "on the page's first update", startsOpen: true },
		{ when: "right after a tap opened it", startsOpen: false },
	])("ends closed, $when", async ({ startsOpen }) => {
		const { log } = await drawOwned({ closesAsItOpens: true, startsOpen });
		if (!startsOpen) {
			await tap("trigger");
		}
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log.at(-1)).toBe("closed");
		expect(log).not.toContain("opened");
	});
});
