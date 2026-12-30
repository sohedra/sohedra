import { MouseButtons } from "@opentui/core/testing";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const LINES = Array.from({ length: 30 }, (_, index) => `Line ${index}`);
const prevent = (event: SohedraEvent<object>) => event.preventSohedraHandler();

/** The combobox opened by a click on its input, the mouse still there. */
async function drawOpen(props: AppProps = {}) {
	const combobox = await drawCombobox(props);
	await combobox.click("input");
	combobox.log.length = 0;
	return combobox;
}

describe("Combobox.Item", () => {
	describe("under the moving mouse", () => {
		it("is highlighted, and focus stays with the input", async () => {
			const { hover, highlighted, focused } = await drawOpen();
			await hover("item Banana");
			expect(highlighted()).toEqual(["Banana"]);
			await hover("item Cherry");
			expect(highlighted()).toEqual(["Cherry"]);
			expect(focused()).toBe("input");
		});

		it("isn't highlighted with `highlightItemOnHover={false}`, and a click still chooses it", async () => {
			const { log, hover, click, press, highlighted } = await drawOpen({
				root: { highlightItemOnHover: false },
			});
			await press("Down");
			await hover("item Banana");
			await hover("page", 35);
			expect(highlighted()).toEqual(["Apple"]);
			await click("item Cherry");
			expect(log).toEqual(['"Cherry":item-press', "false:item-press"]);
		});

		it("loses the highlight as the mouse leaves the list, also once a key moved it before", async () => {
			const { hover, press, highlighted } = await drawOpen();
			await hover("item Banana");
			await hover("page", 35);
			expect(highlighted()).toEqual([]);
			await press("Down");
			await hover("item Cherry");
			expect(highlighted()).toEqual(["Cherry"]);
			await hover("page", 35);
			expect(highlighted()).toEqual([]);
		});

		it("leaves the highlight to the keys once they moved it, as the mouse goes away", async () => {
			const { hover, press, highlighted } = await drawOpen();
			await hover("item Apple");
			await press("Down");
			await hover("page", 35);
			expect(highlighted()).toEqual(["Banana"]);
		});

		it("leaves the keys' highlight as it goes away from where a click chose and closed the list", async () => {
			const { click, press, hover, highlighted } = await drawCombobox({ inside: true });
			await click("trigger");
			await click("item Banana");
			await press("Down");
			await hover("after");
			expect(highlighted()).toEqual(["Banana"]);
		});

		it("doesn't take the keys' highlight when they scroll the list under a mouse at rest", async () => {
			const { hover, press, highlighted, names } = await drawOpen({
				items: LINES,
				list: { maxHeight: 4 },
			});
			await hover("item Line 2");
			for (let i = 0; i < 6; i++) {
				await press("Down");
			}
			expect(highlighted()).toEqual(["Line 8"]);
			expect(names()?.[0]).toBe("Line 5");
		});
	});

	describe("a click", () => {
		it("chooses the item, fills the input, closes the list and leaves focus with the input", async () => {
			const { log, click, names, text, focused } = await drawOpen();
			await click("item Banana");
			expect(names()).toBeNull();
			expect(text()).toBe("Banana");
			expect(focused()).toBe("input");
			expect(log).toEqual(['"Banana":item-press', "false:item-press"]);
		});

		it("runs the item's own press handler once, which can keep it from being chosen", async () => {
			const pressed: string[] = [];
			const { log, click, props, act, names } = await drawOpen({
				itemProps: (name) => ({ onPress: () => void pressed.push(name) }),
			});
			await click("item Banana");
			expect(pressed).toEqual(["Banana"]);
			props.itemProps = () => ({ onPress: prevent });
			await act();
			await click("input");
			log.length = 0;
			await click("item Cherry");
			expect(log).toEqual([]);
			expect(names()).not.toBeNull();
		});

		it("with the right button, or on a disabled item, chooses nothing and runs no handler", async () => {
			const pressed: string[] = [];
			const { log, act, mouse, click, boxOf, names } = await drawOpen({
				itemProps: (name) => ({
					disabled: name === "Cherry",
					onPress: () => void pressed.push(name),
				}),
			});
			const [x, y] = boxOf("item Banana");
			await act(() => mouse.click(x, y, MouseButtons.RIGHT));
			await click("item Cherry");
			expect(names()).not.toBeNull();
			expect(pressed).toEqual([]);
			expect(log).toEqual([]);
		});

		it("that is dragged onto another item chooses that one", async () => {
			const { log, act, mouse, hold, letGo, boxOf, highlighted } = await drawOpen();
			await hold("item Apple");
			const [x, y] = boxOf("item Banana");
			await act(() => mouse.moveTo(x + 1, y));
			expect(highlighted()).toEqual(["Banana"]);
			await letGo("item Banana");
			expect(log).toEqual(['"Banana":item-press', "false:item-press"]);
		});

		it("that ends beside the item it began on chooses nothing", async () => {
			const { log, act, mouse, hold } = await drawOpen();
			await hold("item Apple");
			await act(() => mouse.moveTo(35, 18));
			await act(() => mouse.release(35, 18));
			expect(log).toEqual([]);
		});

		it("on what was never let go on an item before still chooses by a drag onto it", async () => {
			const { log, act, mouse, hold, press, boxOf, letGo } = await drawOpen();
			await hold("item Apple");
			await press("Escape");
			await act(() => mouse.release(35, 18));
			await hold("trigger", 0);
			const [x, y] = boxOf("item Apple");
			await act(() => mouse.moveTo(x + 3, y));
			log.length = 0;
			await letGo("item Apple", 3);
			expect(log).toEqual(['"Apple":item-press', "false:item-press"]);
		});
	});

	describe("a button in it", () => {
		it("hears its click before the item does", async () => {
			const { log, click, focused } = await drawOpen({ removable: true });
			await click("remove Banana");
			expect(log).toEqual(["removed:Banana", '"Banana":item-press', "false:item-press"]);
			expect(focused()).toBe("input");
		});

		it.each(["Enter", "Space"] as const)("hears %s before the item does", async (key) => {
			const { log, focus, press, focused } = await drawOpen({ removable: true });
			await focus("remove Banana");
			await press(key);
			expect(log).toEqual(["removed:Banana", '"Banana":item-press', "false:item-press"]);
			expect(focused()).toBe("input");
		});

		it("isn't pressed by a press that is dragged from it to another item, which is chosen", async () => {
			const { log, act, mouse, hold, letGo, boxOf } = await drawOpen({ removable: true });
			await hold("remove Apple");
			const [x, y] = boxOf("remove Cherry");
			await act(() => mouse.moveTo(x + 1, y));
			await letGo("remove Cherry");
			expect(log).toEqual(['"Cherry":item-press', "false:item-press"]);
		});

		it("leaves the arrows to the list, and the input has the keys again after one", async () => {
			const { log, focus, press, highlighted, focused } = await drawOpen({ removable: true });
			await focus("remove Apple");
			await press("Down");
			expect(highlighted()).toEqual(["Apple [x]"]);
			expect(focused()).toBe("input");
			await press("Down");
			await press("Enter");
			expect(log).toEqual(['"Banana":item-press', "false:item-press"]);
		});
	});

	it("leaves focus with a button in it for a key that neither uses", async () => {
		const { focus, type, focused } = await drawOpen({ removable: true });
		await focus("remove Banana");
		await type("x");
		expect(focused()).toBe("remove Banana");
	});

	it("takes no focus itself", async () => {
		const { focus, focused } = await drawOpen();
		await focus("item Banana");
		expect(focused()).toBe("input");
	});

	it("keeps its highlight when a button in it prevents the arrow it had", async () => {
		const { focus, press, highlighted, focused } = await drawOpen({
			removable: true,
			remove: { onKeyDown: prevent },
		});
		await focus("remove Apple");
		await press("Down");
		expect(highlighted()).toEqual([]);
		expect(focused()).toBe("remove Apple");
	});

	it("is chosen by no quick click on the input that opened the list over the same cells", async () => {
		// The click ends before the popup is placed: at first, it is laid out in the screen's corner.
		const { log, click, names } = await drawCombobox({ value: "Apple" });
		await click("input", 3);
		expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
		expect(log).toEqual(["true:input-press"]);
	});
});
