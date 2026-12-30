import { fireEvent, hostApp, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { focusMoved, startDesktop } from "../../kit/kit-focus.js";
import {
	byId,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	layOutItems,
	selected,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectWithFooter from "./fixtures/select-with-footer.svelte";

holdTimers();

const letters = (...names: string[]) => names.map((name) => ({ value: name, label: name }));

/** The items Lynx was asked to scroll to, and how. */
function followScrolls() {
	const scrolls: string[] = [];
	hostApp.answer("scrollIntoView", ({ scrollIntoViewOptions }, element) => {
		const { block } = scrollIntoViewOptions as { block: string };
		scrolls.push(`${String(element.attribute("data-testid"))} ${block}`);
	});
	return scrolls;
}

describe("Select's keys in the open popup", () => {
	it("move by one item with the arrows, from the item it opened on", async () => {
		const { desktop } = await drawDesktop({ defaultValue: "green" });
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Blue"], "Blue"]);
		await desktop.press("ArrowUp");
		await desktop.press("ArrowUp");
		expect([highlighted(), desktop.focused]).toEqual([["Red"], "Red"]);
	});

	it("go to the first and the last item with Home and End, though they are off", async () => {
		const options = letters("a", "b", "c", "d").map((option) => ({
			...option,
			disabled: option.label === "a" || option.label === "d",
		}));
		const { desktop } = await drawDesktop({ options });
		await desktop.press("Enter");
		const scrolls = followScrolls();
		await desktop.press("End");
		expect(highlighted()).toEqual(["d"]);
		await desktop.press("Home");
		expect(highlighted()).toEqual(["a"]);
		expect(scrolls).toEqual(["d center", "a center"]);
	});

	it("stop at both ends", async () => {
		const { desktop } = await drawDesktop({ options: letters("a", "b") });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["a"]);
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["b"]);
	});

	it("leave the only item highlighted", async () => {
		const { desktop } = await drawDesktop({ options: letters("a") });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press("ArrowUp");
		expect([highlighted(), desktop.focused]).toEqual([["a"], "a"]);
	});

	it.each(["Enter", " "])(
		"take the item with %j once, and give the trigger the focus",
		async (key) => {
			const { log, desktop } = await drawDesktop();
			await desktop.press("ArrowDown");
			await desktop.press("ArrowDown");
			await desktop.press(key);
			await later();
			expect(byId("value").text).toBe("Green");
			expect(log).toEqual([
				"open list-navigation",
				"opened",
				'"green" item-press',
				"close item-press",
				"closed",
			]);
			expect(desktop.focused).toBe("trigger");
		},
	);

	it("pass over the labels and the lines between groups", async () => {
		const { desktop } = await drawDesktop({
			groups: [
				{ name: "Fruit", options: letters("apple", "banana") },
				{ name: "Vegetables", options: letters("carrot", "leek") },
			],
		});
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["carrot"]);
		await desktop.press("End");
		expect(highlighted()).toEqual(["leek"]);
		await desktop.press("Home");
		expect(highlighted()).toEqual(["apple"]);
	});

	it("go on after the app took items out just after the opening", async () => {
		const { desktop, rerender } = await drawDesktop({ options: letters("a", "b", "c", "d", "e") });
		await desktop.press("ArrowDown");
		await rerender({ options: letters("a", "d", "e") });
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["d"]);
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["e"], "e"]);
	});

	it("go on from the item in use once the app put another one before it", async () => {
		const { desktop, rerender } = await drawDesktop({ options: letters("b", "c", "d") });
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("b");
		await rerender({ options: letters("a", "b", "c", "d") });
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["c"], "c"]);
	});

	it("go on in the popup once the app took the item in use away", async () => {
		const { desktop, rerender } = await drawDesktop({ options: letters("a", "b", "c", "d") });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await later();
		expect(desktop.focused).toBe("b");
		await rerender({ options: letters("a", "c", "d") });
		await later();
		expect(desktop.focused).toBe("popup");
		await desktop.press("End");
		expect([highlighted(), desktop.focused]).toEqual([["d"], "d"]);
	});

	it("go on from an item that the app gave the focus", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.focus(byId("Green"));
		expect(highlighted()).toEqual(["Green"]);
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Blue"], "Blue"]);
	});

	it.each([
		{ change: "an item came above it", names: ["new", "a", "b", "c"] },
		{ change: "it went first", names: ["b", "a", "c"] },
		{ change: "it went last", names: ["a", "c", "b"] },
		{ change: "others came and went around it", names: ["d", "b", "e", "a"] },
	])("stay on an item, and Enter picks it, once $change", async ({ names }) => {
		const { desktop, rerender, log } = await drawDesktop({
			options: letters("a", "b", "c"),
			defaultValue: "a",
		});
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("b");
		await rerender({ options: letters(...names) });
		await layOutItems();
		await later();
		expect([highlighted(), desktop.focused]).toEqual([["b"], "b"]);
		log.length = 0;
		await desktop.press("Enter");
		expect(log[0]).toBe('"b" item-press');
	});

	it("end on the item of the last one, however quickly they come", async () => {
		const { desktop } = await drawDesktop({ options: letters("a", "b", "c", "d") });
		await desktop.press("Enter");
		await later();
		/** Presses `keys` before Lynx has told of the focus that the first one moved. */
		const quickly = async (item: string, ...keys: string[]) => {
			const sent = keys.map((key, index) =>
				fireEvent(byId(item), "keydown", { key, timestamp: Date.now() + index }),
			);
			await Promise.all(sent);
			await focusMoved();
		};
		await quickly("a", "ArrowDown", "ArrowDown", "ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["d"], "d"]);
		await quickly("d", "ArrowUp", "ArrowUp", "ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["c"], "c"]);
	});

	it("follow the order that the app gave the items while it is open", async () => {
		const { desktop, rerender } = await drawDesktop({ options: letters("a", "b", "c") });
		await desktop.press("ArrowDown");
		await rerender({ options: letters("c", "a", "b") });
		await layOutItems();
		const seen: unknown[] = [];
		for (const key of ["ArrowDown", "ArrowUp", "ArrowUp", "End"]) {
			await desktop.press(key);
			seen.push(...highlighted());
		}
		expect(seen).toEqual(["b", "a", "c", "b"]);
	});

	it("bring the highlighted item to the middle of the list, both ways, once per key", async () => {
		const names = Array.from({ length: 30 }, (_, index) => `item ${index}`);
		const { desktop } = await drawDesktop({ options: letters(...names) });
		await desktop.press("ArrowDown");
		const scrolls = followScrolls();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press("ArrowUp");
		expect(scrolls).toEqual(["item 1 center", "item 2 center", "item 1 center"]);
	});

	it("go back into the items from another control in the popup", async () => {
		await render(SelectWithFooter, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("add"));
		expect(desktop.focused).toBe("add");
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Red"], "Red"]);
	});

	it("come to the app's own handler before the select's", async () => {
		const heard: string[] = [];
		const { desktop } = await drawDesktop({
			popup: {
				onkeydown: ({ key }) => void heard.push(`popup ${key} on ${highlighted().join()}`),
			},
			item: {
				onkeydown: (event) => {
					heard.push(`item ${event.key} on ${highlighted().join()}`);
					if (event.key === " ") {
						event.preventSohedraHandler();
					}
				},
			},
		});
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(heard).toEqual(["item ArrowDown on Red", "popup ArrowDown on Red"]);
		await desktop.press(" ");
		expect(isShown("popup")).toBe(true);
		expect(selected()).toEqual([]);
	});

	it("press an item with each Space, however fast they come", async () => {
		const { desktop } = await drawDesktop({ multiple: true });
		await desktop.press("ArrowDown");
		const seen: string[][] = [];
		for (let i = 0; i < 4; i++) {
			await desktop.press(" ");
			seen.push(selected());
		}
		expect(seen).toEqual([["Red"], [], ["Red"], []]);
	});

	it("press an item once while a key is held", async () => {
		const onValueChange = vi.fn();
		const { desktop } = await drawDesktop({ multiple: true, onValueChange });
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await desktop.press("Enter", { repeat: true });
		expect(onValueChange).toHaveBeenCalledTimes(1);
	});
});

describe("Select on each desktop", () => {
	it.each(["macOS", "windows", "Linux"] as const)(
		"opens and chooses with keys on %s",
		async (platform) => {
			await render(SelectWithFooter, { systemInfo: { platform } });
			const desktop = startDesktop();
			await desktop.focus(byId("trigger"));
			await desktop.press("Enter");
			await desktop.press("ArrowDown");
			await desktop.press("Enter");
			expect(byId("value").text).toBe("Green");
		},
	);
});

describe("Select on a phone", () => {
	it("listens for no key and gives its views no focus of a desktop's", async () => {
		await drawPhone({ defaultOpen: true });
		for (const id of ["trigger", "popup", "Red"]) {
			expect(byId(id).attribute("focusable")).toBeUndefined();
		}
		await tapOutside();
		await tap("trigger");
		expect(highlighted()).toEqual([]);
	});
});
