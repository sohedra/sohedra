import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawFilterableDesktop,
	highlighted,
	isShown,
	items,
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

	// Lynx tells of no element that moves, so the select keeps the items' old order.
	it.fails("start anew once the items are in another order, without a query", async () => {
		const { desktop, rerender } = await drawFilterableDesktop();
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["France"]);
		await rerender({ countries: [...COUNTRIES].reverse() });
		expect(highlighted()).toEqual([]);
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

	it("goes from the trigger to the input with a letter, which is searched for", async () => {
		const { desktop } = await drawFilterableDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("j");
		expect(desktop.focused).toBe("input");
		expect(searched()).toBe("j");
		expect(items()).toEqual(["Japan"]);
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

	// Nothing in the popup listens to the mouse on Lynx.
	it.fails("comes back to the input as the mouse comes into the popup", async () => {
		const { desktop } = await drawFilterableDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.hover(byId("popup"));
		expect(desktop.focused).toBe("input");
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
