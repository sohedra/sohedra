import { describe, expect, it } from "vitest";

import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import type { AppItem } from "./fixtures/menu-app.svelte";

/** Longer than a typed name waits for its next letter. */
const PAUSE_MS = 800;

const named = (...labels: string[]): AppItem[] => labels.map((label) => ({ label }));

async function drawOpen(items: AppItem[], props: AppProps = {}) {
	const menu = await drawMenu({ items, ...props });
	await menu.openByKey();
	return menu;
}

describe("Menu.Root", () => {
	describe("a name typed in the open menu", () => {
		it("goes to the item whose text starts with it, in either case", async () => {
			const { type, focused, highlighted } = await drawOpen(named("Copy", "Paste", "Print"));
			await type("PR");
			expect(focused()).toBe("item Print");
			expect(highlighted()).toEqual(["Print"]);
		});

		it("goes to the next item with the same letter each time it is typed", async () => {
			const { type, focused } = await drawOpen(named("Copy", "Cut", "Paste", "Crop"));
			const seen: (string | null)[] = [];
			for (let i = 0; i < 3; i++) {
				await type("c");
				seen.push(focused());
			}
			expect(seen).toEqual(["item Cut", "item Crop", "item Copy"]);
		});

		it("starts anew after a pause", async () => {
			const { type, wait, focused } = await drawOpen(named("Copy", "Save", "Archive"));
			await type("s");
			await wait(PAUSE_MS);
			await type("a");
			expect(focused()).toBe("item Archive");
		});

		it("goes on as focus goes to the trigger, and starts anew once that was outside", async () => {
			const { focus, type, focused } = await drawOpen(named("Copy", "Save", "Archive"), {
				root: { modal: false, onOpenChange: (open, details) => !open && details.cancel() },
			});
			await type("s");
			await focus("trigger");
			await type("a");
			expect(focused()).toBe("item Save");
			await focus("after");
			await focus("trigger");
			await type("a");
			expect(focused()).toBe("item Archive");
		});

		it("goes by an item's text when it has no `label`", async () => {
			const { type, focused } = await drawOpen(
				named("Copy", "Paste").map((item) => ({ ...item, bare: true })),
			);
			await type("p");
			expect(focused()).toBe("item Paste");
		});

		it("goes by an item's `label` instead of its text", async () => {
			const { type, focused } = await drawOpen([
				{ label: "Copy" },
				{ label: "Paste", props: { label: "Insert" } },
			]);
			await type("p");
			expect(focused()).toBe("item Copy");
			await type("i");
			expect(focused()).toBe("item Paste");
		});

		it("has letters with accents, and finds a disabled item and one in a group", async () => {
			const { type, wait, focused } = await drawOpen([
				{ label: "Copy" },
				{ label: "Édition", props: { disabled: true } },
				{ label: "More", kind: "group", items: named("Zoom") },
			]);
			await type("é");
			expect(focused()).toBe("item Édition");
			await wait(PAUSE_MS);
			await type("z");
			expect(focused()).toBe("item Zoom");
		});

		it("does nothing when no item has it, and Ctrl or Alt with a letter is no name", async () => {
			const { act, keys, type, focused } = await drawOpen(named("Copy", "Paste"));
			await type("x");
			expect(focused()).toBe("item Copy");
			await act(() => keys.pressKey("p", { ctrl: true }));
			await act(() => keys.pressKey("p", { meta: true }));
			expect(focused()).toBe("item Copy");
		});

		it("scrolls a long list to the item, also after a click opened it", async () => {
			const lines = Array.from({ length: 30 }, (_, index) => `Line ${index}`);
			const { openByMouse, type, highlighted } = await drawMenu({
				items: named(...lines, "Zoom"),
				list: { maxHeight: 5 },
			});
			await openByMouse();
			await type("z");
			expect(highlighted()).toEqual(["Zoom"]);
		});

		it("is typed in no menu that is disabled", async () => {
			const { type, focused } = await drawMenu({ root: { defaultOpen: true, disabled: true } });
			const before = focused();
			await type("p");
			expect(focused()).toBe(before);
		});
	});

	describe("a Space", () => {
		it("in a name is a part of it, and presses neither the item nor a submenu's trigger", async () => {
			const { log, type, focused, listed } = await drawOpen([
				{ label: "Save" },
				{ label: "Save 1" },
				{ label: "Save 2", items: named("Now") },
			]);
			await type("save 2");
			expect(focused()).toBe("item Save 2");
			await type(" ");
			expect(listed("popup Save 2")).toBeNull();
			expect(log).toEqual([]);
		});

		it("in a name that comes all at once on the trigger of the open menu doesn't press that", async () => {
			const { log, openByMouse, focus, send, focused, listed } = await drawMenu({
				items: named("Copy", "Save", "Save as"),
				root: { modal: false },
			});
			await openByMouse();
			await focus("trigger");
			await send("save a");
			expect(listed()).not.toBeNull();
			expect(focused()).toBe("item Save as");
			expect(log).toEqual([]);
		});

		it("in a name ticks no checkbox item and chooses no radio item", async () => {
			const { log, type } = await drawOpen([
				{ label: "Wrap", kind: "checkbox" },
				{ label: "Theme", kind: "radio group", items: [{ label: "Dark", kind: "radio" }] },
			]);
			await type("wrap ");
			await type("d");
			await type("dark ");
			expect(log).toEqual([]);
		});

		it("on its own presses, and is no part of the name typed right after it", async () => {
			const { log, type, focused } = await drawOpen([
				{ label: "Wrap", kind: "checkbox" },
				{ label: "Paste" },
			]);
			await type(" p");
			expect(log).toEqual(["Wrap:true:item-press"]);
			expect(focused()).toBe("item Paste");
		});

		it("on the popup itself leaves the next one to press an item", async () => {
			const { log, openByMouse, press } = await drawMenu();
			await openByMouse();
			await press("Space");
			await press("Down");
			await press("Space");
			expect(log).toEqual(["Copy", "false:item-press"]);
		});

		it("presses in a menu that closed on a typed name and opened again", async () => {
			const { log, type, press, openByKey } = await drawOpen([{ label: "Wrap", kind: "checkbox" }]);
			await type("w");
			await press("Escape");
			await openByKey();
			await press("Space");
			expect(log).toEqual(["Wrap:true:item-press"]);
		});
	});

	it("types nothing on the trigger of a closed menu, and two quick Spaces open and press", async () => {
		const { log, focus, type, focused } = await drawMenu();
		await focus("trigger");
		await type("p");
		expect(focused()).toBe("trigger");
		await type("  ");
		expect(log).toEqual(["true:trigger-press", "Copy", "false:item-press"]);
	});
});
