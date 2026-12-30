import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	type ComboboxPageProps,
	cover,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	items,
	selected,
	tap,
	typed,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES } from "./fixtures/app-combobox.svelte";

holdTimers();

const TRIGGER = { left: 24, top: 100, width: 340, height: 48 };
const places = [
	{ where: "beside the popup", isInside: false },
	{ where: "in the popup", isInside: true },
];

/** The combobox on a desktop, with the mouse button down on its trigger. */
async function holdTrigger(props: ComboboxPageProps = {}) {
	const page = await drawDesktop(props);
	await fireEvent.layout(byId("trigger"), TRIGGER);
	await page.desktop.hold(byId("trigger"));
	await later();
	expect(isShown("popup")).toBe(true);
	return page;
}

describe.each(places)("A mouse press on the trigger, with the input $where", ({ isInside }) => {
	it("opens the popup once, as the button goes down, and gives the input the focus", async () => {
		const { log, desktop } = await holdTrigger({ isInside });
		expect(log).toEqual(["open trigger-press", "opened"]);
		await desktop.release(byId("trigger"));
		await fireEvent(byId("trigger"), "tap");
		await later();
		expect([isShown("popup"), log.length, desktop.focused]).toEqual([true, 2, "input"]);
	});

	it("closes it again with the next click, and keeps a control its focus", async () => {
		const { log, desktop } = await drawDesktop({ isInside });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("trigger"));
		await later();
		expect([isShown("popup"), log.at(-2)]).toEqual([false, "close trigger-press"]);
		expect(desktop.focused).toBe(isInside ? "trigger" : "input");
	});

	it("gives the input the focus once as it opens, and not as it closes", async () => {
		const onfocus = vi.fn();
		const { desktop } = await drawDesktop({ isInside, hasGroup: false, input: { onfocus } });
		await desktop.focus(byId("save"));
		onfocus.mockClear();
		for (const isOpen of [true, false]) {
			await desktop.click(byId("trigger"));
			await later();
			expect([isShown("popup"), onfocus.mock.calls.length]).toEqual([isOpen, 1]);
		}
	});

	it("goes on to an item, which it takes where the button is released", async () => {
		const { log, desktop } = await holdTrigger({ isInside });
		await desktop.hover(byId("Berlin"));
		expect(highlighted()).toEqual(["Berlin"]);
		await desktop.release(byId("Berlin"));
		await fireEvent(byId("page"), "tap");
		await later();
		expect(log.slice(2)).toEqual(['"Berlin" item-press', "close item-press", "closed"]);
		expect(desktop.focused).toBe(isInside ? "trigger" : "input");
	});

	it("takes one of several values once, though Lynx also tells of a tap there", async () => {
		const { log, desktop } = await holdTrigger({ isInside, multiple: true });
		await desktop.release(byId("Berlin"));
		await fireEvent(byId("Berlin"), "tap");
		await later();
		expect([selected(), isShown("popup")]).toEqual([["Berlin"], true]);
		expect(log.slice(2)).toEqual(['["Berlin"] item-press']);
	});

	it("takes the focus from elsewhere on the page", async () => {
		const { desktop } = await drawDesktop({ isInside });
		await desktop.focus(byId("save"));
		await desktop.click(byId("trigger"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
	});

	it("opens nothing once the app's `onmousedown` handler stops the press", async () => {
		const onmousedown = (event: { preventSohedraHandler(): void }) => event.preventSohedraHandler();
		const { log, desktop } = await drawDesktop({ isInside, trigger: { onmousedown } });
		await desktop.click(byId("trigger"));
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});

	it("opens nothing with the other button", async () => {
		const { desktop } = await drawDesktop({ isInside });
		await desktop.rightClick(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(false);
	});
});

describe("A mouse press on the trigger that is released outside", () => {
	it.each([
		{ where: "beside the popup", isInside: false, isOpen: true },
		{ where: "in the popup", isInside: true, isOpen: false },
	])("leaves the popup open: $isOpen, with the input $where", async ({ isInside, isOpen }) => {
		const { log, desktop } = await holdTrigger({ isInside });
		await desktop.release(byId("page"));
		await later();
		expect(isShown("popup")).toBe(isOpen);
		expect(log.includes("close cancel-open")).toBe(!isOpen);
	});

	it.each([
		{ px: 5, isOpen: true },
		{ px: 6, isOpen: false },
	])("counts as on it up to 5 px off, and is $px px off: open $isOpen", async ({ px, isOpen }) => {
		await holdTrigger({ isInside: true });
		await fireEvent(byId("page"), "mouseup", { pageX: 100, pageY: TRIGGER.top - px });
		await later();
		expect(isShown("popup")).toBe(isOpen);
	});

	it("takes nothing on an item that the mouse never came to", async () => {
		const { log } = await holdTrigger();
		await fireEvent(byId("Berlin"), "mouseup");
		await later();
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("presses no button in an item that the popup put under the mouse", async () => {
		const pressed: string[] = [];
		const remove = (name: string) => ({ ontap: () => void pressed.push(name) });
		const { log, desktop } = await holdTrigger({ remove });
		await fireEvent(byId("remove Berlin"), "mouseup");
		await fireEvent(byId("remove Berlin"), "tap");
		await later();
		expect([pressed, log]).toEqual([[], ["open trigger-press", "opened"]]);
		await desktop.click(byId("remove Berlin"));
		expect(pressed).toEqual(["Berlin"]);
	});

	it("covers a modal combobox's page only once the button is up", async () => {
		const { desktop } = await holdTrigger({ isInside: true, modal: true });
		expect(cover()).toBeUndefined();
		await desktop.release(byId("trigger"));
		await later();
		expect(cover()).toBeDefined();
		await desktop.click(cover()!);
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("leaves it open with a backdrop of the app's that comes over the trigger", async () => {
		await holdTrigger({ isInside: true, hasBackdrop: true });
		await fireEvent(byId("backdrop"), "mouseup", { pageX: 100, pageY: 120 });
		await fireEvent(byId("backdrop"), "tap");
		await later();
		expect(isShown("popup")).toBe(true);
	});
});

describe("The trigger's keys on a desktop", () => {
	it.each([
		{ key: "Enter", reason: "trigger-press" },
		{ key: " ", reason: "trigger-press" },
		{ key: "ArrowDown", reason: "list-navigation" },
		{ key: "ArrowUp", reason: "list-navigation" },
	])("open the popup with $key, whose input then has the focus", async ({ key, reason }) => {
		const { log, desktop } = await drawDesktop({ isInside: true });
		await desktop.press(key);
		await later();
		expect([log, desktop.focused]).toEqual([[`open ${reason}`, "opened"], "input"]);
	});

	it("give the focus to an input beside the popup with an arrow, also while it is open", async () => {
		const { api, desktop } = await drawDesktop();
		await desktop.focus(byId("trigger"));
		await desktop.press("ArrowDown");
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
		api.root.close();
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("ArrowUp");
		expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
	});

	it("start on the selected item", async () => {
		const { desktop } = await drawDesktop({ isInside: true, defaultValue: "Berlin" });
		await desktop.press("ArrowDown");
		await later();
		expect(highlighted()).toEqual(["Berlin"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Bologna"]);
	});

	it("open it without its transition, which a mouse press doesn't", async () => {
		const { desktop, unmount } = await drawDesktop({ isInside: true });
		await desktop.press("Enter");
		expect(classesOf("popup")).toContain("ui-instant-click");
		unmount();
		const { desktop: other } = await drawDesktop({ isInside: true });
		await other.click(byId("trigger"));
		expect(classesOf("popup")).not.toContain("ui-instant-click");
	});

	it("do nothing on one that has just been turned off", async () => {
		const { log, desktop, rerender } = await drawDesktop({ isInside: true });
		await rerender({ trigger: { disabled: true } });
		for (const key of ["ArrowDown", "b", "Enter"]) {
			await desktop.press(key);
		}
		expect(log).toEqual([]);
	});

	it("start a new name once the focus has been elsewhere", async () => {
		const { desktop } = await drawDesktop({ isInside: true });
		await desktop.press("b");
		await desktop.focus(byId("save"));
		await later(1);
		await desktop.focus(byId("trigger"));
		await desktop.press("a");
		expect(byId("value").text).toBe("Ankara");
	});

	it("keep the focus when the app refuses to open", async () => {
		const { desktop } = await drawDesktop({
			isInside: true,
			onOpenChange: (_open, details) => details.cancel(),
		});
		await desktop.press("ArrowDown");
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "trigger"]);
	});

	it("choose an item by its name while it is closed", async () => {
		const { log, desktop } = await drawDesktop({ isInside: true });
		await desktop.type("bo");
		await later();
		expect([byId("value").text, isShown("popup")]).toEqual(["Bologna", false]);
		expect(log).toEqual(['"Berlin" none', '"Bologna" none']);
	});

	it("go on to the next item with the letter, and keep the value when none matches", async () => {
		const { desktop } = await drawDesktop({ isInside: true });
		const values: string[] = [];
		for (const key of ["b", "b", "b", "x"]) {
			await desktop.press(key);
			await later(1000);
			values.push(byId("value").text);
		}
		expect(values).toEqual(["Berlin", "Bologna", "Berlin", "Berlin"]);
	});

	it("choose by a name again after the popup was open", async () => {
		const { desktop } = await drawDesktop({ isInside: true });
		await desktop.press("Enter");
		await later();
		await desktop.press("Escape");
		await later();
		await desktop.press("a");
		expect([byId("value").text, isShown("popup")]).toEqual(["Ankara", false]);
	});

	it("choose one that only the app's own markup names, by its value", async () => {
		const { desktop } = await drawDesktop({ isInside: true, isListed: false, off: ["Berlin"] });
		await desktop.press("b");
		await later();
		expect([byId("value").text, isShown("popup")]).toEqual(["Bologna", false]);
	});

	it("take a Space in a name for a part of it", async () => {
		const { desktop } = await drawDesktop({ isInside: true });
		await desktop.type("são p");
		await later();
		expect([byId("value").text, isShown("popup")]).toEqual(["São Paulo", false]);
		await later(1000);
		await desktop.press(" ");
		await later();
		expect(isShown("popup")).toBe(true);
	});

	it.each([{ multiple: true }, { readOnly: true }, { disabled: true }])(
		"choose nothing by a name with %o",
		async (props) => {
			const { log, desktop } = await drawDesktop({ isInside: true, ...props });
			if (desktop.focused) {
				await desktop.press("b");
			}
			expect(log).toEqual([]);
		},
	);
});

describe("Combobox.Trigger", () => {
	it("calls the app's `ontap` once for a tap", async () => {
		const ontap = vi.fn();
		await drawPhone({ trigger: { ontap } });
		await tap("trigger");
		expect(ontap).toHaveBeenCalledTimes(1);
	});

	it("calls the app's `ontap` once for a click and for a key", async () => {
		const ontap = vi.fn();
		const { desktop } = await drawDesktop({ trigger: { ontap } });
		await desktop.click(byId("trigger"));
		expect(ontap).toHaveBeenCalledTimes(1);
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		expect(ontap).toHaveBeenCalledTimes(2);
	});

	it("opens nothing once the app's `ontap` stops a phone's tap", async () => {
		const { log } = await drawPhone({
			trigger: {
				ontap: (event) => (event as { preventSohedraHandler?(): void }).preventSohedraHandler?.(),
			},
		});
		await tap("trigger");
		expect(log).toEqual([]);
	});

	it("leaves a phone's keyboard as it is, open or closed", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("trigger"));
		await later();
		expect([isShown("popup"), phone.keyboard, phone.moves]).toEqual([true, null, []]);
		await phone.tap(byId("input"));
		await phone.tap(byId("trigger"));
		await later();
		expect([isShown("popup"), phone.keyboard]).toEqual([false, "input"]);
	});

	it("has the id the app gives it, else the combobox's while the input is in the popup", async () => {
		const { rerender } = await drawPhone({ isInside: true, id: "city" });
		expect(byId("trigger").attribute("id")).toBe("city");
		await rerender({ trigger: { id: "own" } });
		expect(byId("trigger").attribute("id")).toBe("own");
	});

	it("says what the app styles it by", async () => {
		const { rerender } = await drawPhone({ isInside: true, required: true });
		expect(classesOf("trigger")).toEqual(expect.arrayContaining(["ui-required", "ui-placeholder"]));
		await rerender({ value: "Berlin", readOnly: true, required: false });
		expect(classesOf("trigger")).toContain("ui-readonly");
		expect(classesOf("trigger")).not.toContain("ui-required");
		expect(classesOf("trigger")).not.toContain("ui-placeholder");
		await rerender({ items: [] });
		expect(classesOf("trigger")).toContain("ui-list-empty");
	});

	it("is off with its own `disabled`, while the input still opens the popup", async () => {
		const { log, desktop } = await drawDesktop({ trigger: { disabled: true } });
		await desktop.focus(byId("save"));
		await desktop.click(byId("trigger"));
		await later();
		expect([log, classesOf("trigger").includes("ui-disabled")]).toEqual([[], true]);
		expect(desktop.focused).toBe("save");
		await desktop.click(byId("input"));
		await later();
		expect([items(), typed()]).toEqual([CITIES, ""]);
	});
});
