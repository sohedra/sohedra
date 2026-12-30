import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { Toast } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { later } from "../../kit/kit-time.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawn,
	drawPhone,
	holdClock,
	isShown,
	tap,
	toasts,
} from "../../kit/kit-toast.js";
import ToastTwo from "./fixtures/toast-two.svelte";

holdClock();

const isExpanded = () => classesOf("viewport").includes("ui-expanded");

/** The page with the toasts "one" and "two", and the focus in its text field. */
async function draw(props = {}) {
	const page = await drawDesktop(props);
	await page.add("one");
	await page.add("two");
	await page.desktop.focus(byId("note"));
	return page;
}

describe("F6 on a desktop", () => {
	it("takes the focus to the first toast, which holds them, and back", async () => {
		const { desktop } = await draw();
		await later(3000);
		await desktop.press("F6");
		await later();
		expect([desktop.focused, isExpanded()]).toEqual(["two", true]);
		await later(60_000);
		await desktop.press("F6");
		await later();
		expect([desktop.focused, isExpanded(), toasts().length]).toEqual(["note", false, 2]);
		await later(2000);
		await later();
		expect(toasts()).toEqual([]);
	});

	it("does nothing without toasts", async () => {
		const { desktop } = await drawDesktop();
		await desktop.focus(byId("note"));
		await desktop.press("F6");
		await later();
		expect(desktop.focused).toBe("note");
	});

	it("takes the focus from nowhere, and leaves it nowhere", async () => {
		const { desktop } = await draw();
		await desktop.focus(null);
		await fireEvent(byId("page").parent!, "keydown", { key: "F6" });
		await later();
		expect(desktop.focused).toBe("two");
		await desktop.press("F6");
		await later();
		expect([desktop.focused, isExpanded()]).toEqual([null, false]);
	});

	it("takes it to the first of two providers' toasts, and back", async () => {
		const [mail, files] = [Toast.createToastManager(), Toast.createToastManager()];
		await render(ToastTwo, {
			systemInfo: { platform: "macOS" },
			props: { managers: [mail, files] },
		});
		const desktop = startDesktop();
		mail.add({ id: "mail", title: "Sent" });
		files.add({ id: "files", title: "Saved" });
		await drawn();
		for (const id of ["mail", "files"]) {
			await fireEvent.layout(byId(id), { left: 0, top: 0, width: 300, height: 48 });
		}
		await desktop.focus(byId("first add"));
		await desktop.press("F6");
		await later();
		expect(desktop.focused).toBe("mail");
		await desktop.press("F6");
		await later();
		expect(desktop.focused).toBe("first add");
	});

	it("passes over a toast on its way out", async () => {
		const { manager, desktop } = await draw();
		startTransitions();
		manager.close("two");
		await later(1);
		await desktop.press("F6");
		await later();
		expect(desktop.focused).toBe("one");
	});
});

describe("Escape on a toast", () => {
	it("closes it and gives the next one the focus, and at last what had it before", async () => {
		const { desktop } = await draw();
		await desktop.press("F6");
		await later();
		await desktop.press("Escape");
		await later();
		expect([toasts(), desktop.focused]).toEqual([["one"], "one"]);
		await desktop.press("Escape");
		await later();
		expect([toasts(), desktop.focused]).toEqual([[], "note"]);
	});

	it("closes it from a button in it too", async () => {
		const { desktop } = await draw();
		await desktop.focus(byId("two close"));
		await desktop.press("Escape");
		await later();
		expect([toasts(), desktop.focused]).toEqual([["one"], "one"]);
	});

	it("leaves the first one to a field in it that clears itself", async () => {
		const { desktop } = await draw({ cards: { hasSearch: true } });
		await desktop.focus(byId("two search"));
		await desktop.press("Escape");
		await later();
		expect([toasts(), byId("two search").text]).toEqual([["two", "one"], ""]);
	});

	it("leaves a popover beside it open, which takes the next one", async () => {
		const { log, desktop } = await draw({ hasPopup: true });
		await desktop.focus(byId("two"));
		await desktop.press("Escape");
		await later();
		expect([toasts(), isShown("popup"), log]).toEqual([["one"], true, []]);
		await desktop.focus(byId("popup"));
		await desktop.press("Escape");
		await later();
		expect([toasts(), isShown("popup"), log]).toEqual([["one"], false, ["popover false"]]);
	});

	it("does nothing to the toasts while the focus is on the page", async () => {
		const { desktop } = await draw();
		await desktop.press("Escape");
		await later();
		expect(toasts()).toEqual(["two", "one"]);
	});
});

describe("The focus as a toast closes", () => {
	it("goes back to the page when a click closes the last toast that had it", async () => {
		const { manager, desktop } = await draw();
		await desktop.press("F6");
		await later();
		manager.close();
		await later();
		expect([toasts(), desktop.focused]).toEqual([[], "note"]);
	});

	it("goes nowhere else when the page element that had it is gone", async () => {
		const { desktop, rerender } = await draw();
		await desktop.press("F6");
		await later();
		await rerender({ hasNote: false });
		await desktop.press("F6");
		await later();
		expect([desktop.focused, isExpanded()]).toEqual([null, false]);
	});

	it("stays where it is on the page", async () => {
		const { desktop } = await draw();
		await tap("two close");
		await later();
		expect([toasts(), desktop.focused]).toEqual([["one"], "note"]);
	});

	it("moves nowhere on a phone, whose keyboard stays open", async () => {
		const { add, phone } = await drawPhone();
		await add("one");
		await phone.tap(byId("note"));
		phone.moves.length = 0;
		await phone.tap(byId("one close"));
		await later();
		expect([toasts(), phone.keyboard, phone.moves]).toEqual([[], "note", []]);
	});
});
