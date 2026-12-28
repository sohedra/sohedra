import type { KeyEvent } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { drawSearch } from "../../kit/kit-menu.js";

describe("Menu.Input", () => {
	it("has focus and highlights nothing after a click that opened the menu", async () => {
		const { openByMouse, focused, highlighted } = await drawSearch();
		await openByMouse();
		expect(focused()).toBe("input");
		expect(highlighted()).toEqual([]);
	});

	it.each([
		{ key: "Enter", item: "Copy" },
		{ key: "Down", item: "Copy" },
		{ key: "Up", item: "Paste" },
	] as const)(
		"has focus after $key on the trigger, with $item highlighted",
		async ({ key, item }) => {
			const { openByKey, focused, highlighted } = await drawSearch();
			await openByKey(key);
			expect(focused()).toBe("input");
			expect(highlighted()).toEqual([item]);
		},
	);

	it("moves the highlight with the arrows, through the field between the last item and the first", async () => {
		const { openByMouse, press, highlighted, focused } = await drawSearch();
		await openByMouse();
		const seen: string[][] = [];
		for (let i = 0; i < 5; i++) {
			await press("Down");
			seen.push(highlighted());
		}
		expect(seen).toEqual([["Copy"], ["Cut"], ["Paste"], [], ["Copy"]]);
		await press("Up");
		await press("Up");
		expect(highlighted()).toEqual(["Paste"]);
		expect(focused()).toBe("input");
	});

	it("stops at the ends with `loopFocus={false}`", async () => {
		const { openByKey, press, highlighted } = await drawSearch({ root: { loopFocus: false } });
		await openByKey("Up");
		await press("Down");
		expect(highlighted()).toEqual(["Paste"]);
	});

	it("starts from the first match once something is typed", async () => {
		const { openByMouse, press, type, highlighted } = await drawSearch();
		await openByMouse();
		await press("Down");
		await press("Down");
		await type("p");
		expect(highlighted()).toEqual([]);
		await press("Down");
		expect(highlighted()).toEqual(["Copy"]);
		await press("Down");
		expect(highlighted()).toEqual(["Paste"]);
	});

	it("presses the highlighted item with Enter, once, and closes", async () => {
		const { openByMouse, type, press, others, listed, focused } = await drawSearch();
		await openByMouse();
		await type("cu");
		await press("Down");
		await press("Enter");
		expect(others()).toEqual(["Cut", "false:item-press"]);
		expect(listed()).toBeNull();
		expect(focused()).toBe("trigger");
	});

	it("presses nothing with Enter without a highlight, or on a disabled item", async () => {
		const { openByMouse, press, others, highlighted, listed } = await drawSearch({
			items: [{ label: "Copy", props: { disabled: true } }],
		});
		await openByMouse();
		await press("Enter");
		await press("Down");
		expect(highlighted()).toEqual(["Copy"]);
		await press("Enter");
		expect(others()).toEqual([]);
		expect(listed()).not.toBeNull();
	});

	it("ticks a checkable item with Enter, and keeps its text and the highlight", async () => {
		const { openByMouse, type, press, ticked, highlighted, textIn, focused } = await drawSearch({
			items: [{ label: "Wrap", kind: "checkbox" }],
		});
		await openByMouse();
		await type("wr");
		await press("Down");
		await press("Enter");
		expect(ticked()).toEqual(["Wrap"]);
		expect(highlighted()).toEqual(["Wrap"]);
		expect(textIn("input")).toBe("wr");
		expect(focused()).toBe("input");
	});

	describe("Space", () => {
		it("presses the highlighted item while the field is empty, and does nothing without one", async () => {
			const { openByMouse, press, others, textIn } = await drawSearch();
			await openByMouse();
			await press("Space");
			expect(textIn("input")).toBe("");
			await press("Down");
			await press("Space");
			expect(others()).toEqual(["Copy", "false:item-press"]);
		});

		it("is a part of a text, also with a highlight", async () => {
			const { openByMouse, type, press, textIn, others } = await drawSearch({
				items: [{ label: "Save as" }],
			});
			await openByMouse();
			await type("save");
			await press("Down");
			await press("Space");
			expect(textIn("input")).toBe("save ");
			expect(others()).toEqual([]);
		});
	});

	it("moves in its text with Home and End, and without one in the list from an item", async () => {
		const { openByMouse, type, press, textIn, highlighted } = await drawSearch();
		await openByMouse();
		await type("u");
		await press("Home");
		await type("c");
		expect(textIn("input")).toBe("cu");
		await press("Back");
		await press("End");
		await press("Back");
		await press("Down");
		await press("End");
		expect(highlighted()).toEqual(["Paste"]);
		await press("Home");
		expect(highlighted()).toEqual(["Copy"]);
	});

	it("leaves its items' names to the field: a letter goes to none of them", async () => {
		const { openByKey, type, highlighted, textIn } = await drawSearch({
			filter: { filter: null },
		});
		await openByKey();
		await type("p");
		expect(textIn("input")).toBe("p");
		expect(highlighted()).not.toEqual(["Paste"]);
	});

	describe("the app's own key handler", () => {
		type Heard = SohedraEvent<KeyEvent>;

		it("on the field can keep the keys from the list, not from the text", async () => {
			const { openByMouse, press, type, highlighted, textIn } = await drawSearch({
				input: { onKeyDown: (event: Heard) => event.preventSohedraHandler() },
			});
			await openByMouse();
			await press("Down");
			expect(highlighted()).toEqual([]);
			await type("c");
			expect(textIn("input")).toBe("c");
		});

		it("on the popup hears what is typed in the field, once", async () => {
			const heard: string[] = [];
			const { openByMouse, type, press, textIn } = await drawSearch({
				popup: { onKeyDown: (event: Heard) => void heard.push(event.name) },
			});
			await openByMouse();
			await type("cu");
			await press("Back");
			expect(heard).toEqual(["c", "u", "backspace"]);
			expect(textIn("input")).toBe("c");
		});
	});

	describe("on another control in the popup", () => {
		it("a letter goes on in the field, once, and an arrow in the list", async () => {
			const { openByMouse, focus, type, press, textIn, focused, highlighted, queries } =
				await drawSearch({ popupButton: true });
			await openByMouse();
			await focus("undo");
			await type("c");
			expect(focused()).toBe("input");
			expect(textIn("input")).toBe("c");
			expect(queries()).toEqual(['"c":input-change']);
			await focus("undo");
			await press("Down");
			expect(focused()).toBe("input");
			expect(highlighted()).toEqual(["Copy"]);
		});

		it("Enter presses that alone, and Shift+Tab closes the menu", async () => {
			const { openByMouse, focus, press, others, focused } = await drawSearch({
				popupButton: true,
			});
			await openByMouse();
			await focus("undo");
			await press("Enter");
			expect(others()).toEqual(["undo"]);
			expect(focused()).toBe("undo");
			await press("Tab", { shift: true });
			expect(others()).toEqual(["undo", "false:focus-out"]);
			expect(focused()).toBe("trigger");
		});

		it("an arrow stays with a select that opens on it", async () => {
			const { openByMouse, focus, press, linesOf, highlighted } = await drawSearch({
				select: true,
			});
			await openByMouse();
			await focus("scope");
			await press("Down");
			expect(linesOf("scopes")).toEqual(["Here"]);
			expect(highlighted()).toEqual([]);
		});
	});

	describe("on the trigger of the open menu", () => {
		const open = { root: { modal: false } };

		it("an arrow goes on in the list, with focus back on the field", async () => {
			const { openByMouse, focus, press, focused, highlighted } = await drawSearch(open);
			await openByMouse();
			await focus("trigger");
			await press("Down");
			expect(focused()).toBe("input");
			expect(highlighted()).toEqual(["Copy"]);
		});

		it("a letter goes on in the field, once, and the arrows to the sides do nothing", async () => {
			const { openByMouse, focus, press, type, focused, textIn, queries } = await drawSearch(open);
			await openByMouse();
			await focus("trigger");
			await press("Left");
			await press("Right");
			expect(focused()).toBe("trigger");
			await type("c");
			expect(focused()).toBe("input");
			expect(textIn("input")).toBe("c");
			expect(queries()).toEqual(['"c":input-change']);
		});

		it("the app's own key handler can keep the key there", async () => {
			const { openByMouse, focus, type, focused, textIn } = await drawSearch({
				...open,
				trigger: { onKeyDown: (event: SohedraEvent<KeyEvent>) => event.preventSohedraHandler() },
			});
			await openByMouse();
			await focus("trigger");
			await type("c");
			expect(focused()).toBe("trigger");
			expect(textIn("input")).toBe("");
		});
	});

	describe("onItemHighlighted", () => {
		it("tells the label and why, as the highlight moves and goes", async () => {
			const told: [string | undefined, string][] = [];
			const { openByMouse, press, type, hover } = await drawSearch({
				root: { onItemHighlighted: (_, { label, reason }) => void told.push([label, reason]) },
			});
			await openByMouse();
			await press("Down");
			await hover("item Cut");
			await type("p");
			expect(told).toEqual([
				["Copy", "keyboard"],
				["Cut", "pointer"],
				[undefined, "none"],
			]);
		});
	});
});
