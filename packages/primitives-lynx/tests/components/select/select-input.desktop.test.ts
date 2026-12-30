import { fireEvent, hostApp, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawFilterableDesktop,
	highlighted,
	isShown,
	items,
	layOutItems,
	searched,
	selected,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { COUNTRIES } from "./fixtures/select-filterable.svelte";

holdTimers();

const ALL = COUNTRIES.map(({ label }) => label);

describe("A filterable select opened on a desktop", () => {
	it.each([
		{ how: "a click", open: "click" },
		{ how: "Enter", open: "Enter" },
	])("gives its input the focus after $how", async ({ open }) => {
		const { desktop } = await drawFilterableDesktop();
		if (open === "click") {
			await desktop.click(byId("trigger"));
		} else {
			await desktop.press(open);
		}
		await later();
		expect(desktop.focused).toBe("input");
	});

	it.each([
		{ key: "ArrowDown", name: "Australia" },
		{ key: "Enter", name: "Australia" },
		{ key: "ArrowUp", name: "Japan" },
	])("starts on $name with $key", async ({ key, name }) => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.press(key);
		await later();
		expect(highlighted()).toEqual([name]);
		expect(desktop.focused).toBe("input");
	});

	it.each(["Enter", " "])("stays open while %j is held after it opened it", async (key) => {
		const { log, desktop } = await drawFilterableDesktop();
		await desktop.press(key);
		await later();
		await desktop.press(key, { repeat: true });
		await later();
		expect([log, isShown("popup"), searched()]).toEqual([["open trigger-press"], true, ""]);
	});

	it.each(["ArrowDown", "ArrowUp", "Enter"])(
		"starts on the selected item with %s, and the arrows go on from it",
		async (key) => {
			const { desktop } = await drawFilterableDesktop({ defaultValue: "fr" });
			await desktop.press(key);
			await later();
			expect(highlighted()).toEqual(["France"]);
			await desktop.press("ArrowDown");
			expect(highlighted()).toEqual(["Germany"]);
		},
	);

	it("highlights nothing for the app's own opening after a key that the app refused", async () => {
		let refuses = true;
		const { desktop, rerender } = await drawFilterableDesktop({
			open: false,
			onOpenChange: (_open, details) => {
				if (refuses) {
					details.cancel();
				}
			},
		});
		await desktop.press("ArrowDown");
		await later();
		refuses = false;
		await rerender({ open: true });
		await later();
		expect(isShown("popup")).toBe(true);
		expect(highlighted()).toEqual([]);
	});

	it("highlights nothing for the app's own opening after a key that the app didn't act on", async () => {
		const { desktop, rerender } = await drawFilterableDesktop({ open: false, appliesOpen: false });
		await desktop.press("ArrowDown");
		await later();
		expect(isShown("popup")).toBe(false);
		await rerender({ open: true });
		await later();
		expect(isShown("popup")).toBe(true);
		expect(highlighted()).toEqual([]);
	});

	it("highlights nothing for the app's own opening after one with a key", async () => {
		const { desktop, rerender } = await drawFilterableDesktop();
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		await rerender({ open: true });
		await later();
		expect(highlighted()).toEqual([]);
	});
});

describe("Select.Input's keys on a desktop", () => {
	it("start from the first item shown after typing, and pass through the input at the ends", async () => {
		const { desktop } = await drawFilterableDesktop({ defaultValue: "de" });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.type("an");
		expect(items()).toEqual(["France", "Germany", "Japan"]);
		expect(highlighted()).toEqual([]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["France"]);
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual([]);
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["Japan"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual([]);
	});

	it("go around within the items with autoHighlight", async () => {
		const { desktop } = await drawFilterableDesktop({ provider: { autoHighlight: true } });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.type("an");
		expect(highlighted()).toEqual(["France"]);
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["Japan"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["France"]);
	});

	it("leave the first match highlighted as typing moves it away from under the mouse", async () => {
		const { desktop } = await drawFilterableDesktop({ provider: { autoHighlight: true } });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.type("a");
		await desktop.hover(byId("Australia"));
		await desktop.type("n");
		expect(highlighted()).toEqual(["France"]);
		await desktop.hover(null);
		expect(highlighted()).toEqual(["France"]);
	});

	it("take the highlighted item once with Enter, though Lynx confirms the text for it too", async () => {
		const { log, desktop } = await drawFilterableDesktop({ multiple: true });
		await desktop.press("Enter");
		await later();
		await desktop.press("Enter");
		expect(log.filter((entry) => entry.includes("item-press"))).toEqual(['["au"] item-press']);
		expect(selected()).toEqual(["Australia"]);
	});

	it("close with Enter on an item, and give the trigger the focus", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.press("Enter");
		await later();
		expect(byId("value").text).toBe("Australia");
		expect(desktop.focused).toBe("trigger");
	});

	it("close with Escape, and give the trigger the focus", async () => {
		const { log, desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.type("jap");
		await desktop.press("Escape");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toContain("close escape-key");
		expect(desktop.focused).toBe("trigger");
	});

	it("close with Shift+Tab, and give the trigger the focus", async () => {
		const { log, desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.press("Tab", { shiftKey: true });
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toContain("close focus-out");
		expect(desktop.focused).toBe("trigger");
	});

	it("give the trigger the focus with Shift+Tab before the popup has animated out", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		startTransitions();
		await desktop.press("Tab", { shiftKey: true });
		expect(isShown("popup")).toBe(true);
		expect(desktop.focused).toBe("trigger");
	});

	it("leave the focus in the input with a Shift+Tab whose close the app refuses", async () => {
		const { desktop } = await drawFilterableDesktop({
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
		expect(isShown("popup")).toBe(true);
		expect(desktop.focused).toBe("input");
	});

	it("close once Tab has moved the focus past the popup", async () => {
		const { log, desktop } = await drawFilterableDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.press("Tab");
		await desktop.focus(byId("send"));
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toContain("close focus-out");
		expect(desktop.focused).toBe("send");
	});

	it("press the highlighted item with Space while the field is empty", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		await desktop.press(" ");
		expect(byId("value").text).toBe("France");
	});

	it("press it again and again with Space in a `multiple` select, which isn't typed", async () => {
		const { desktop } = await drawFilterableDesktop({ multiple: true });
		await desktop.press("Enter");
		await later();
		await desktop.type(" ");
		expect([selected(), searched(), highlighted()]).toEqual([["Australia"], "", ["Australia"]]);
		await desktop.type(" ");
		expect([selected(), searched(), highlighted()]).toEqual([[], "", ["Australia"]]);
		// One that is pasted comes without a key.
		await fireEvent(byId("input"), "input", { value: "ja" });
		expect(items()).toEqual(["Japan"]);
	});

	it("are an input method's while that composes a text, which filters once it is there", async () => {
		const { log, desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		const compose = (value: string, isComposing: boolean) =>
			fireEvent(byId("input"), "input", { value, isComposing });
		await compose("ja", true);
		for (const key of ["ArrowDown", "Enter", " ", "Escape"]) {
			await desktop.press(key);
		}
		expect([items(), isShown("popup")]).toEqual([ALL, true]);
		await compose("ja", false);
		expect(items()).toEqual(["Japan"]);
		expect(log.join()).not.toContain("item-press");
	});

	it("press nothing with Space without a highlight, or once there is a text", async () => {
		const { log, desktop } = await drawFilterableDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.press(" ");
		expect(isShown("popup")).toBe(true);
		await desktop.type("ger");
		await desktop.press("ArrowDown");
		await desktop.press(" ");
		expect(isShown("popup")).toBe(true);
		expect(log.join()).not.toContain("item-press");
	});

	it("go to the ends of the list with Home and End, but leave them to the caret in a text", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.press("End");
		expect(highlighted()).toEqual(["Japan"]);
		await desktop.press("Home");
		expect(highlighted()).toEqual(["Australia"]);
		await desktop.type("an");
		await desktop.press("ArrowDown");
		await desktop.press("End");
		await desktop.press("ArrowDown", { shiftKey: true });
		expect(highlighted()).toEqual(["France"]);
	});

	it("start anew once the app's items took the place of the highlighted ones", async () => {
		const { desktop, rerender } = await drawFilterableDesktop({ provider: { filter: null } });
		await desktop.press("Enter");
		await later();
		await desktop.type("q");
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["France"]);
		await rerender({
			countries: [
				{ value: "no", label: "Norway" },
				{ value: "pe", label: "Peru" },
			],
		});
		expect(highlighted()).toEqual([]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Norway"]);
	});

	it("start anew once the items are in another order, without a query", async () => {
		const { desktop, rerender } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["France"]);
		await rerender({ countries: [...COUNTRIES].reverse() });
		await layOutItems();
		expect(highlighted()).toEqual([]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Japan"]);
	});

	it("do nothing once the popup is on its way out", async () => {
		const { log, desktop } = await drawFilterableDesktop({
			onOpenChange: (open, details) => {
				if (!open) {
					details.preventUnmountOnClose();
				}
			},
		});
		await desktop.press("Enter");
		await later();
		await desktop.press("Escape");
		log.length = 0;
		for (const key of ["ArrowDown", "Enter", " "]) {
			await desktop.press(key);
		}
		expect(log).toEqual([]);
		expect(highlighted()).toEqual(["Australia"]);
	});

	it.each([
		{ what: "a read-only select", props: { readOnly: true } },
		{
			what: "an item that is off",
			props: { countries: [{ value: "jp", label: "Japan", disabled: true }] },
		},
	])("take nothing with Enter from $what, and leave it open", async ({ props }) => {
		const { log, desktop } = await drawFilterableDesktop(props);
		await desktop.click(byId("trigger"));
		await later();
		await desktop.press("ArrowDown");
		expect(highlighted()).toHaveLength(1);
		await desktop.press("Enter");
		expect(isShown("popup")).toBe(true);
		expect(log.join()).not.toContain("item-press");
	});

	it("call no handler of the app's on an item that is off", async () => {
		const ontap = vi.fn();
		const { desktop } = await drawFilterableDesktop({
			countries: [{ value: "jp", label: "Japan", disabled: true }],
			item: { ontap },
		});
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Japan"]);
		await desktop.press("Enter");
		expect(ontap).not.toHaveBeenCalled();
	});
});

describe("The list of a filterable select on a desktop", () => {
	it("stays where the mouse scrolled it among the matches when it is laid out again", async () => {
		const { desktop } = await drawFilterableDesktop({ provider: { autoHighlight: true } });
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 800, height: 600 });
		await desktop.press("Enter");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 200, height: 120 });
		await later();
		await desktop.type("a");
		expect(highlighted()).toEqual(["Australia"]);
		const scrolledTo = vi.fn();
		hostApp.answer("scrollIntoView", scrolledTo);
		await userEvent.scrollTo(byId("list"), { y: 40 });
		await fireEvent.layout(byId("list"), { left: 0, top: 0, width: 200, height: 80 });
		await later();
		expect(scrolledTo).not.toHaveBeenCalled();
	});
});

describe("Typing on the closed trigger of a filterable select", () => {
	it("takes the match without opening, and leaves no query for the next opening", async () => {
		const { log, desktop } = await drawFilterableDesktop();
		await desktop.type("j");
		expect(log).toEqual(['"jp" none']);
		expect(isShown("popup")).toBe(false);
		await desktop.press("Enter");
		await later();
		expect(searched()).toBe("");
		expect(items()).toEqual(ALL);
	});

	it("finds an item that a kept query leaves out", async () => {
		const { desktop } = await drawFilterableDesktop({ provider: { value: "jap" } });
		await desktop.type("f");
		expect(byId("value").text).toBe("France");
	});
});

describe("The focus in an open filterable select", () => {
	it("goes from the trigger to the input with an arrow, which moves the highlight", async () => {
		const { desktop } = await drawFilterableDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("input");
		expect(highlighted()).toEqual(["France"]);
	});

	it("goes from the trigger to the input with a letter, which adds to what is searched for", async () => {
		const { desktop } = await drawFilterableDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.type("a");
		await desktop.focus(byId("trigger"));
		await desktop.press("p");
		expect(desktop.focused).toBe("input");
		expect(searched()).toBe("ap");
		expect(items()).toEqual(["Japan"]);
	});

	it("comes with no letter from the trigger into an input that is off", async () => {
		const { desktop } = await drawFilterableDesktop({ modal: false, input: { disabled: true } });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("j");
		expect(searched()).toBe("");
		expect(items()).toHaveLength(4);
	});

	it("stays in the input when an item is asked to take it", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("France"));
		expect(desktop.focused).toBe("input");
	});

	it("goes back to the trigger with an item taken, and only leaving that checks the field", async () => {
		const validate = vi.fn(() => null);
		const { desktop } = await drawFilterableDesktop({
			field: { validationMode: "onBlur", validate },
		});
		await desktop.press("Enter");
		await later();
		startTransitions();
		await desktop.press("Enter");
		await fireEvent(byId("popup"), "transitionend");
		await later();
		expect(desktop.focused).toBe("trigger");
		expect(validate).not.toHaveBeenCalled();
		await desktop.focus(byId("send"));
		await later();
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it("goes on from the popup itself to the input", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("popup"));
		await later();
		expect(desktop.focused).toBe("input");
	});

	it.each([
		{ on: "an item of several values", id: "Japan", props: { multiple: true } },
		{ on: "the list", id: "list", props: {} },
		{ on: "the popup's own ground", id: "popup", props: {} },
		{ on: "Clear", id: "clear", props: { provider: { defaultValue: "a" } } },
	])("stays in the input for a click on $on", async ({ id, props }) => {
		const { desktop } = await drawFilterableDesktop(props);
		await desktop.press("Enter");
		await later();
		await desktop.click(byId(id));
		await later();
		expect(desktop.focused).toBe("input");
	});

	it("comes back to the input as the mouse comes into the popup", async () => {
		const { desktop } = await drawFilterableDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.hover(byId("popup"));
		expect(desktop.focused).toBe("input");
	});

	it("stays in the select in the popup as the mouse moves over the popup beside that", async () => {
		const { desktop } = await drawFilterableDesktop({ hasInnerSelect: true });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("inner-trigger"));
		await desktop.hover(byId("list"));
		expect(desktop.focused).toBe("inner-trigger");
		await desktop.press("ArrowDown");
		await later();
		expect(desktop.focused).toBe("Asia");
		await desktop.hover(byId("popup"));
		expect(desktop.focused).toBe("Asia");
	});

	it("stays in the input as the mouse highlights an item, which Enter then takes", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		expect(classesOf("input")).not.toContain("ui-highlighted");
		await desktop.hover(byId("Germany"));
		expect([highlighted(), desktop.focused]).toEqual([["Germany"], "input"]);
		expect(classesOf("input")).toContain("ui-highlighted");
		await desktop.press("Enter");
		expect(byId("value").text).toBe("Germany");
	});

	it("stays in the input as the mouse leaves the item, and Enter takes nothing", async () => {
		const { desktop, log } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.hover(byId("Germany"));
		await desktop.hover(byId("input"));
		await later();
		expect([highlighted(), desktop.focused]).toEqual([[], "input"]);
		await desktop.press("Enter");
		expect(log).toEqual(["open trigger-press"]);
	});

	it("takes an item with one press from the trigger", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.hold(byId("trigger"));
		await later(400);
		await desktop.release(byId("Germany"));
		expect(byId("value").text).toBe("Germany");
	});

	it("doesn't show on the input once a letter on the trigger highlighted a match", async () => {
		const { desktop } = await drawFilterableDesktop({
			modal: false,
			provider: { autoHighlight: true },
		});
		await desktop.click(byId("trigger"));
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("j");
		expect([desktop.focused, highlighted()]).toEqual(["input", ["Japan"]]);
		expect(classesOf("input")).not.toContain("ui-highlighted");
	});

	it("shows on the input until a key highlights an item, and again at the next click", async () => {
		const { desktop } = await drawFilterableDesktop();
		await desktop.click(byId("trigger"));
		await later();
		expect(classesOf("input")).toContain("ui-highlighted");
		await desktop.press("ArrowDown");
		expect(classesOf("input")).not.toContain("ui-highlighted");
		await desktop.press("ArrowUp");
		expect(classesOf("input")).toContain("ui-highlighted");
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		await desktop.click(byId("trigger"));
		await later();
		expect(classesOf("input")).toContain("ui-highlighted");
	});
});
