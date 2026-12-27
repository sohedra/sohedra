import { userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	cover,
	drawDesktop,
	drawOwned,
	drawPhone,
	goBack,
	isShown,
	overlayOf,
	selected,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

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

	it("covers the page while it is modal, so the tap that closes it presses nothing there", async () => {
		await drawPhone();
		await tap("trigger");
		// The longer side of the phone's screen of 390 by 844, however it turns.
		expect(cover()).toHaveStyle({ width: "844px", height: "844px", left: "0", top: "0" });
		await tapOutside();
		expect(isShown("popup")).toBe(false);
		await tap("save");
	});

	it("leaves the page to its user while it isn't modal", async () => {
		const { log } = await drawPhone({ modal: false });
		await tap("trigger");
		expect(cover()).toBeUndefined();
		expect(byId("portal").attribute("event-through")).toBe(true);
		await tap("save");
		expect(log.slice(2)).toEqual(["save", "close outside-press", "closed"]);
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

	it("stays open beside its trigger when that takes the focus", async () => {
		const { desktop } = await drawDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(true);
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

describe("Select with a choice", () => {
	it("keeps the page's own tap from choosing", async () => {
		const { log } = await drawPhone({ modal: false });
		await tap("trigger");
		await userEvent.tap(byId("page"));
		expect(selected()).toEqual([]);
		expect(log).toContain("close outside-press");
	});
});
