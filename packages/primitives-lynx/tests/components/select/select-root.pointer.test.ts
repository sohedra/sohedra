import { fireEvent, hostApp, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import {
	byId,
	cover,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	selected,
	type SelectPageProps,
	tap,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppOption } from "./fixtures/app-select.svelte";
import SelectPair from "./fixtures/select-pair.svelte";
import SelectWithFooter from "./fixtures/select-with-footer.svelte";

holdTimers();

const names = (...labels: string[]) => labels.map((label) => ({ value: label, label }));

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

describe("A press on a select's item", () => {
	it("calls the app's handler once, on a tap and on a key", async () => {
		const taps: unknown[] = [];
		const { desktop } = await drawDesktop({
			multiple: true,
			onItemTap: (value) => void taps.push(value),
		});
		await desktop.press("ArrowDown");
		await tap("Green");
		expect(taps).toEqual(["green"]);
		await desktop.press("Enter");
		expect(taps).toEqual(["green", "red"]);
	});

	it("takes nothing and leaves the popup open once the app's handler stops it", async () => {
		const { log } = await drawPhone({
			onItemTap: (_value, event) => {
				(event as { preventSohedraHandler?(): void }).preventSohedraHandler?.();
			},
		});
		await tap("trigger");
		await tap("Green");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("takes nothing with the right button", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.rightClick(byId("Green"));
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["opened"]);
	});

	it("takes nothing when the finger scrolls the list from it, and leaves the highlight", async () => {
		const { log } = await drawPhone({ defaultValue: "green" });
		await tap("trigger");
		await fireEvent(byId("Green"), "touchstart");
		await fireEvent(byId("Green"), "touchmove");
		// Lynx ends the touch so once a scroll view takes it over, and sends no tap.
		await fireEvent(byId("Green"), "touchcancel");
		await later();
		expect(highlighted()).toEqual(["Green"]);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});
});

describe.each(["Android", "macOS"] as const)("A button in a select's item on %s", (platform) => {
	const press = async (id: string, props: SelectPageProps) => {
		if (platform === "Android") {
			const { log } = await drawPhone({ defaultOpen: true, ...props });
			await tap(id);
			return log;
		}
		const { log, desktop } = await drawDesktop({ defaultOpen: true, ...props });
		await desktop.click(byId(id));
		return log;
	};

	it("hears the press once, before the item takes it", async () => {
		const heard: string[] = [];
		const onValueChange = (value: unknown) => void heard.push(`value ${String(value)}`);
		const remove = ({ label }: AppOption) => ({ ontap: () => void heard.push(`remove ${label}`) });
		await press("remove Green", { remove, onValueChange });
		expect(heard).toEqual(["remove Green", "value green"]);
	});

	it("keeps the press from the item when it catches it", async () => {
		const heard: string[] = [];
		const remove = ({ label }: AppOption) => ({
			oncatchtap: () => void heard.push(`remove ${label}`),
		});
		const log = await press("remove Green", { remove });
		expect(heard).toEqual(["remove Green"]);
		expect(log).toEqual(["opened"]);
		expect(isShown("popup")).toBe(true);
	});
});

describe("onItemHighlighted", () => {
	it("tells of the selected item as it opens, and of none as it closes", async () => {
		const { told, onItemHighlighted } = followHighlights();
		await drawPhone({ defaultValue: "green", onItemHighlighted });
		await tap("trigger");
		expect(told).toEqual([["green", "none", 1]]);
		await tap("Blue");
		await later();
		expect(told).toEqual([
			["green", "none", 1],
			[undefined, "none", -1],
		]);
	});

	it("tells of each item that a key goes to", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ onItemHighlighted });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		expect(told).toEqual([
			["red", "none", 0],
			["green", "keyboard", 1],
			[undefined, "none", -1],
		]);
	});

	it("tells of an item that typing found as one that a key went to", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({
			options: names("Apple", "Banana"),
			onItemHighlighted,
		});
		await desktop.press("ArrowDown");
		told.length = 0;
		await desktop.type("b");
		expect(told).toEqual([["Banana", "keyboard", 1]]);
	});
});

describe("The mouse over a select's items", () => {
	it("highlights and focuses the item it moves over", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Green"));
		expect(highlighted()).toEqual(["Green"]);
		expect(desktop.focused).toBe("Green");
	});

	it("moves the highlight from one item to the next without a moment of none", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ defaultOpen: true, onItemHighlighted });
		await desktop.hover(byId("Green"));
		await desktop.hover(byId("Blue"));
		expect(told).toEqual([
			["green", "pointer", 1],
			["blue", "pointer", 2],
		]);
	});

	it("takes the highlight away as it leaves the list or the window, so Enter takes nothing", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { log, desktop } = await drawDesktop({ defaultOpen: true, onItemHighlighted });
		await desktop.hover(byId("Green"));
		await desktop.hover(null);
		await later();
		expect(told).toEqual([
			["green", "pointer", 1],
			[undefined, "pointer", -1],
		]);
		expect(desktop.focused).toBe("popup");
		await desktop.press("Enter");
		expect(log).toEqual(["opened"]);
	});

	it("hands the highlight to the keys, and takes it back with its next move", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Green"));
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Blue"]);
		await desktop.hover(byId("Red"));
		expect(highlighted()).toEqual(["Red"]);
		await desktop.press("Enter");
		expect(byId("value").text).toBe("Red");
	});

	it("takes the highlight back from the keys on the item it rests on", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Green"));
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Blue"]);
		await desktop.hover(byId("Green"));
		expect([highlighted(), desktop.focused]).toEqual([["Green"], "Green"]);
	});

	it("takes it back as an app with alignMouseEventWithW3C hears of its moves", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Green"));
		await desktop.press("ArrowDown");
		await fireEvent(byId("Green"), "mousemove", { pageY: 40 });
		expect(highlighted()).toEqual(["Green"]);
	});

	it("leaves the highlight that the keys moved as it goes from the item it rested on", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Green"));
		await desktop.press("ArrowDown");
		await desktop.hover(null);
		await later();
		expect([highlighted(), desktop.focused]).toEqual([["Blue"], "Blue"]);
	});

	it("leaves the focus on another control in the popup as it leaves the list", async () => {
		await render(SelectWithFooter, {
			systemInfo: { platform: "macOS" },
			props: { defaultOpen: true },
		});
		const desktop = startDesktop();
		await desktop.hover(byId("Green"));
		await desktop.focus(byId("add"));
		await desktop.hover(byId("add"));
		await later();
		expect([highlighted(), desktop.focused]).toEqual([[], "add"]);
	});

	it("highlights an item that is off, and scrolls nothing", async () => {
		const { desktop } = await drawDesktop({
			defaultOpen: true,
			options: [...names("a"), { value: "b", label: "b", disabled: true }],
		});
		await later();
		const scrolls = vi.fn();
		hostApp.answer("scrollIntoView", scrolls);
		await desktop.hover(byId("b"));
		expect(highlighted()).toEqual(["b"]);
		expect(scrolls).not.toHaveBeenCalled();
	});
});

const TRIGGER = { left: 24, top: 100, width: 340, height: 48 };

/** The select on a desktop, with the mouse button down on its trigger for `ms`. */
async function holdTrigger(props: SelectPageProps = {}, ms = 0) {
	const page = await drawDesktop(props);
	await fireEvent.layout(byId("trigger"), TRIGGER);
	await page.desktop.hold(byId("trigger"));
	await later(ms);
	expect(isShown("popup")).toBe(true);
	return page;
}

describe("One press from the trigger to an item", () => {
	it("opens the select and takes the item the button is released on", async () => {
		const { log, desktop } = await holdTrigger({}, 400);
		await desktop.release(byId("Green"));
		expect(byId("value").text).toBe("Green");
		await later();
		expect(log).toEqual([
			"open trigger-press",
			"opened",
			'"green" item-press',
			"close item-press",
			"closed",
		]);
		expect(desktop.focused).toBe("trigger");
	});

	it("closes the select again when the button is released outside it", async () => {
		const { log, desktop } = await holdTrigger({}, 400);
		await desktop.release(byId("page"));
		expect(isShown("popup")).toBe(false);
		expect(log).toContain("close cancel-open");
	});

	it.each([
		{ px: 5, isOpen: true },
		{ px: 6, isOpen: false },
	])("slips $px px off the trigger, and leaves it open: $isOpen", async ({ px, isOpen }) => {
		await holdTrigger();
		await fireEvent(byId("page"), "mouseup", { pageX: 100, pageY: TRIGGER.top - px });
		expect(isShown("popup")).toBe(isOpen);
	});

	it("leaves the select open when the button is released in the popup beside the items", async () => {
		const { desktop } = await holdTrigger({}, 400);
		await desktop.release(byId("popup"));
		expect(isShown("popup")).toBe(true);
	});

	it("takes nothing on an item that the popup put under the mouse, also with its tap", async () => {
		const onItemTap = vi.fn();
		const { log, desktop } = await holdTrigger({ onItemTap });
		await desktop.release(byId("Green"));
		await fireEvent(byId("Green"), "tap");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
		expect(onItemTap).not.toHaveBeenCalled();
	});

	it("presses no button that the popup put under the mouse", async () => {
		const heard: string[] = [];
		const remove = ({ label }: AppOption) => ({ ontap: () => void heard.push(label) });
		const { log, desktop } = await holdTrigger({ remove });
		await desktop.release(byId("remove Green"));
		await fireEvent(byId("remove Green"), "tap");
		await later();
		expect(heard).toEqual([]);
		expect(log).toEqual(["open trigger-press", "opened"]);
		await desktop.click(byId("remove Green"));
		expect(heard).toEqual(["Green"]);
	});

	it("leaves the open select in use when the app takes the trigger away during it", async () => {
		const { log, rerender, desktop } = await holdTrigger({}, 400);
		await rerender({ hasTrigger: false });
		await desktop.click(byId("Green"));
		expect(log).toContain('"green" item-press');
	});

	it.each([
		{ drag: "7", by: 3, shown: "Choose" },
		{ drag: "8", by: 4, shown: "Green" },
	])("shows $shown after $drag px over the items, however short it was", async ({ by, shown }) => {
		const { desktop } = await holdTrigger();
		await desktop.hover(byId("Red"));
		await fireEvent(byId("Red"), "mousemove", { buttons: 1, pageY: 2 });
		await fireEvent(byId("Red"), "mousemove", { buttons: 1, pageY: 4 });
		await desktop.hover(byId("Green"));
		await fireEvent(byId("Green"), "mousemove", { buttons: 1, pageY: by });
		await desktop.release(byId("Green"));
		expect(byId("value").text).toBe(shown);
	});

	it("takes nothing on an item that is off, and calls none of its handlers", async () => {
		const onItemTap = vi.fn();
		const options = [{ value: "a", label: "a", disabled: true }];
		const { log, desktop } = await holdTrigger({ options, onItemTap }, 400);
		await desktop.release(byId("a"));
		expect(onItemTap).not.toHaveBeenCalled();
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("calls the item's handler once, with a tap that it can stop", async () => {
		const taps: unknown[] = [];
		const { desktop } = await holdTrigger(
			{
				onItemTap(value, event) {
					taps.push(value, event.type);
					(event as { preventSohedraHandler?(): void }).preventSohedraHandler?.();
				},
			},
			400,
		);
		await desktop.release(byId("Green"));
		expect(taps).toEqual(["green", "tap"]);
		expect(isShown("popup")).toBe(true);
	});

	it("takes one of several values once, and the arrows go on from it", async () => {
		const { desktop } = await holdTrigger({ multiple: true }, 400);
		await desktop.release(byId("Green"));
		await fireEvent(byId("Green"), "tap");
		await later();
		expect(selected()).toEqual(["Green"]);
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Blue"], "Blue"]);
	});

	it("isn't one more press on an item that a click takes", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true, multiple: true });
		await later(400);
		await desktop.click(byId("Green"));
		expect(log).toEqual(["opened", '["green"] item-press']);
	});

	it("may also start on another item", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await later(400);
		await desktop.hold(byId("Red"));
		await desktop.release(byId("Green"));
		expect(byId("value").text).toBe("Green");
	});

	it("closes nothing that was opened anew since", async () => {
		const { desktop } = await holdTrigger({ modal: false }, 400);
		await desktop.press("Escape");
		await later();
		await desktop.press("Enter");
		await later();
		expect(isShown("popup")).toBe(true);
		await desktop.release(byId("page"));
		expect(isShown("popup")).toBe(true);
	});
});

describe("A click in a select's popup that leaves it open", () => {
	it("keeps the focus on the item it took in a `multiple` select, for the keys to go on", async () => {
		const { desktop } = await drawDesktop({ multiple: true });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("Green"));
		expect(selected()).toEqual(["Green"]);
		expect(desktop.focused).toBe("Green");
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Blue"], "Blue"]);
	});

	it("keeps the focus on an item that is off", async () => {
		const options = [{ value: "a", label: "a", disabled: true }, ...names("b")];
		const { desktop } = await drawDesktop({ options });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("a"));
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("b");
	});

	it("keeps the focus in the popup beside the items, so that Escape closes it", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("popup"));
		expect(desktop.focused).toBe("popup");
		await desktop.press("Escape");
		expect(isShown("popup")).toBe(false);
	});
});

describe("A click on a select's trigger with the mouse", () => {
	it("opens the select once, as the button goes down, and calls the trigger's handler", async () => {
		const ontap = vi.fn();
		const { log, desktop } = await drawDesktop({ trigger: { ontap } });
		await desktop.click(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
		expect(ontap).toHaveBeenCalledOnce();
	});

	it("opens nothing once the app's `onmousedown` handler stops the press", async () => {
		const onmousedown = (event: { preventSohedraHandler(): void }) => event.preventSohedraHandler();
		const { log, desktop } = await drawDesktop({ trigger: { onmousedown } });
		await desktop.click(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual([]);
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		expect(isShown("popup")).toBe(true);
	});

	it("closes nothing with a press that the app's handler stops, wherever that is released", async () => {
		let isStopped = false;
		const onmousedown = (event: { preventSohedraHandler(): void }) => {
			if (isStopped) {
				event.preventSohedraHandler();
			}
		};
		const { desktop } = await holdTrigger({ modal: false, trigger: { onmousedown } });
		await desktop.release(byId("trigger"));
		await later();
		isStopped = true;
		await desktop.hold(byId("trigger"));
		await desktop.release(byId("page"));
		await later();
		expect(isShown("popup")).toBe(true);
	});

	it.each([true, false])("closes it again with the next one, modal: %s", async (modal) => {
		const { log, desktop } = await drawDesktop({ modal });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(cover() ?? byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log.filter((what) => what.startsWith("open "))).toHaveLength(1);
	});

	it("covers the page only once the button is up, so that the press ends on the trigger", async () => {
		const { desktop } = await holdTrigger();
		expect(cover()).toBeUndefined();
		await desktop.release(byId("trigger"));
		await later();
		expect(cover()).toBeDefined();
	});

	it("leaves it open with a backdrop of the app's that comes over the trigger", async () => {
		const { desktop } = await holdTrigger({ hasBackdrop: true });
		await desktop.hover(byId("backdrop"));
		await fireEvent(byId("backdrop"), "mouseup", { pageX: 100, pageY: 120 });
		await fireEvent(byId("backdrop"), "tap");
		await later();
		expect(isShown("popup")).toBe(true);
		await desktop.click(byId("backdrop"));
		expect(isShown("popup")).toBe(false);
	});

	it("leaves the next press alone, though Lynx told of no release outside the window", async () => {
		const { log, desktop } = await holdTrigger({ modal: false }, 400);
		await desktop.click(byId("save"));
		expect(log.slice(2)).toEqual(["save", "close outside-press", "closed"]);
	});

	it("closes the select beside it that was open", async () => {
		await render(SelectPair, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.click(byId("from"));
		await later();
		expect([isShown("from-popup"), isShown("to-popup")]).toEqual([true, false]);
		await desktop.click(byId("to"));
		await later();
		expect([isShown("from-popup"), isShown("to-popup")]).toEqual([false, true]);
	});

	it("opens nothing while the select is off", async () => {
		const { desktop } = await drawDesktop({ disabled: true });
		await desktop.click(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(false);
	});
});
