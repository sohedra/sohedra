import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	type ComboboxPageProps,
	confirm,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	selected,
	tap,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** What onItemHighlighted told: the value, the reason and the index. */
function followHighlights() {
	const told: unknown[][] = [];
	return {
		told,
		onItemHighlighted: (value: unknown, details: { reason: string; index: number }) => {
			told.push([value, details.reason, details.index]);
		},
	};
}
const stop = (event: unknown) =>
	(event as { preventSohedraHandler?(): void }).preventSohedraHandler?.();

describe("A press on an item", () => {
	it("calls the app's `ontap` once for a tap and for the confirm key", async () => {
		const onItemTap = vi.fn();
		await drawPhone({ onItemTap, multiple: true, defaultOpen: true, autoHighlight: true });
		await tap("Ankara");
		expect(onItemTap).toHaveBeenCalledTimes(1);
		await type("be");
		await confirm();
		expect(onItemTap.mock.calls.map(([name]) => name)).toEqual(["Ankara", "Berlin"]);
	});

	it("calls it once for a click and for Enter", async () => {
		const pressed: string[] = [];
		const { desktop } = await drawDesktop({
			onItemTap: (name, event) => void pressed.push(`${name} ${event.type}`),
			multiple: true,
			defaultOpen: true,
		});
		await later();
		await desktop.click(byId("Ankara"));
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		expect(pressed).toEqual(["Ankara tap", "Athens keydown"]);
	});

	it("tells the app which key took it, or that a click did", async () => {
		const told: string[] = [];
		const { desktop } = await drawDesktop({
			multiple: true,
			defaultOpen: true,
			onValueChange(_value, { event }) {
				const { type, key } = event as { type: string; key?: string };
				told.push(key === undefined ? type : `${type} ${key}`);
			},
		});
		await later();
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await desktop.press(" ");
		await desktop.click(byId("Berlin"));
		expect(told).toEqual(["keydown Enter", "keydown  ", "tap"]);
	});

	it("takes nothing once the app's handler stops it", async () => {
		const { log, desktop } = await drawDesktop({ onItemTap: (_name, event) => stop(event) });
		await desktop.click(byId("input"));
		await later();
		await desktop.click(byId("Berlin"));
		await desktop.hover(byId("Berlin"));
		await desktop.press("Enter");
		expect([isShown("popup"), log]).toEqual([true, ["open input-press", "opened"]]);
	});

	it("takes nothing with the other button", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Berlin"));
		await desktop.rightClick(byId("Berlin"));
		expect(log).toEqual(["opened"]);
	});

	it("takes nothing when the finger scrolls the list from it", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		await fireEvent(byId("Berlin"), "touchstart");
		await fireEvent(byId("Berlin"), "touchmove");
		// Lynx ends the touch so once a scroll view takes it over, and sends no tap.
		await fireEvent(byId("Berlin"), "touchcancel");
		await later();
		expect([log, highlighted()]).toEqual([["opened"], []]);
	});

	it("takes nothing on one that is off, which calls no handler", async () => {
		const onItemTap = vi.fn();
		const { log, desktop } = await drawDesktop({ off: ["Berlin"], onItemTap, defaultOpen: true });
		await desktop.click(byId("Berlin"));
		await later();
		expect(highlighted()).toEqual(["Berlin"]);
		await desktop.press("Enter");
		expect([log, classesOf("Berlin").includes("ui-disabled")]).toEqual([["opened"], true]);
		expect(onItemTap).not.toHaveBeenCalled();
	});

	it("takes no focus itself on a desktop, which the input keeps", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.focus(byId("Berlin"));
		expect(desktop.focused).toBe("input");
	});

	it("leaves the input its text and keyboard on a phone, with several values", async () => {
		const { phone } = await drawPhone({ multiple: true, isInside: true });
		await phone.tap(byId("trigger"));
		await phone.tap(byId("input"));
		await phone.tap(byId("Berlin"));
		await phone.tap(byId("Athens"));
		expect([selected(), phone.keyboard]).toEqual([["Athens", "Berlin"], "input"]);
	});
});

describe("A mouse press that is dragged over the items", () => {
	async function drag(from: string, to: string, props: ComboboxPageProps = {}) {
		const page = await drawDesktop({ defaultOpen: true, ...props });
		await later();
		page.log.length = 0;
		await page.desktop.hold(byId(from));
		await page.desktop.release(byId(to));
		await later();
		return page;
	}

	it.each(["Ankara", "status"])("takes the one it is released on, from %s", async (from) => {
		const { log, desktop } = await drag(from, "Berlin");
		expect(log).toEqual(['"Berlin" item-press', "close item-press", "closed"]);
		expect([typed(), desktop.focused]).toEqual(["Berlin", "input"]);
	});

	it("takes one of several, and the arrows go on from it", async () => {
		const { desktop } = await drag("Ankara", "Berlin", { multiple: true });
		expect(selected()).toEqual(["Berlin"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Bologna"]);
	});

	it("isn't one more press on an item that a click takes", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true, multiple: true });
		await desktop.click(byId("Berlin"));
		await desktop.click(byId("Berlin"));
		expect(log).toEqual(["opened", '["Berlin"] item-press', "[] item-press"]);
	});

	it("calls the item's handler once, with a tap that it can stop", async () => {
		const pressed: string[] = [];
		const { log } = await drag("Ankara", "Berlin", {
			onItemTap(name, event) {
				pressed.push(`${name} ${event.type}`);
				stop(event);
			},
		});
		expect([pressed, log]).toEqual([["Berlin tap"], []]);
	});

	it("takes nothing with the other button", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true });
		await fireEvent(byId("Ankara"), "mousedown", { button: 2, buttons: 2 });
		await desktop.hover(byId("Berlin"));
		await fireEvent(byId("Berlin"), "mouseup", { button: 2 });
		expect(log).toEqual(["opened"]);
	});

	it.each([{ off: ["Berlin"] }, { readOnly: true }])("takes nothing with %o", async (props) => {
		const { log } = await drag("Ankara", "Berlin", props);
		expect(log).toEqual([]);
	});
});

describe.each(["phone", "desktop"] as const)("A button in an item on a %s", (device) => {
	async function press(remove: ComboboxPageProps["remove"], props: ComboboxPageProps = {}) {
		if (device === "phone") {
			const { log } = await drawPhone({ defaultOpen: true, remove, ...props });
			await tap("remove Berlin");
			return log;
		}
		const { log, desktop } = await drawDesktop({ defaultOpen: true, remove, ...props });
		await desktop.click(byId("remove Berlin"));
		return log;
	}

	it("hears the press once, before the item takes it", async () => {
		const heard: string[] = [];
		await press((name) => ({ ontap: () => void heard.push(`remove ${name}`) }), {
			onValueChange: (value) => void heard.push(`value ${String(value)}`),
		});
		expect(heard).toEqual(["remove Berlin", "value Berlin"]);
	});

	it("keeps the press from the item when it catches it", async () => {
		const heard: string[] = [];
		const log = await press((name) => ({ oncatchtap: () => void heard.push(name) }));
		expect([heard, log.filter((entry) => !entry.startsWith("open"))]).toEqual([["Berlin"], []]);
	});
});

describe("The mouse over the items", () => {
	it("moves the highlight from one to the next, and takes it away as it leaves", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ defaultOpen: true, onItemHighlighted });
		await desktop.hover(byId("Berlin"));
		await desktop.hover(byId("Bologna"));
		await desktop.hover(null);
		await later();
		expect(told).toEqual([
			["Berlin", "pointer", 2],
			["Bologna", "pointer", 3],
			[undefined, "pointer", -1],
		]);
		expect([highlighted(), desktop.focused]).toEqual([[], "input"]);
	});

	it("hands the highlight to the keys, and takes it back with its next move", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Berlin"));
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Bologna"]);
		await desktop.hover(null);
		await later();
		expect(highlighted()).toEqual(["Bologna"]);
		await desktop.hover(byId("Ankara"));
		expect(highlighted()).toEqual(["Ankara"]);
	});

	it("scrolls nothing, where a key scrolls to its item", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await later();
		const scrolls: unknown[] = [];
		hostApp.answer("scrollIntoView", (_, element) => {
			scrolls.push(element.attribute("data-testid"));
		});
		await desktop.hover(byId("Berlin"));
		expect(scrolls).toEqual([]);
		await desktop.press("ArrowDown");
		expect(scrolls).toEqual(["Bologna"]);
	});

	it("highlights nothing in a combobox that is off", async () => {
		const { desktop } = await drawDesktop({ disabled: true, defaultOpen: true });
		await desktop.hover(byId("Berlin"));
		expect(highlighted()).toEqual([]);
	});

	it("highlights nothing with a finger", async () => {
		const { told, onItemHighlighted } = followHighlights();
		await drawPhone({ defaultOpen: true, multiple: true, onItemHighlighted });
		await tap("Berlin");
		await fireEvent(byId("Athens"), "mouseenter");
		expect([told, highlighted()]).toEqual([[], []]);
	});
});

describe("Combobox.ItemIndicator", () => {
	it("is there while its item is selected, or always where the app keeps it", async () => {
		const { rerender } = await drawPhone({ defaultOpen: true, multiple: true });
		expect(isShown("Berlin-check")).toBe(false);
		await tap("Berlin");
		expect(isShown("Berlin-check")).toBe(true);
		await tap("Berlin");
		await later();
		expect(isShown("Berlin-check")).toBe(false);
		await rerender({ check: { keepMounted: true } });
		expect(isShown("Berlin-check")).toBe(true);
	});
});
