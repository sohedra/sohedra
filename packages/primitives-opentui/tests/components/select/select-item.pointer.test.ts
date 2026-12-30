import { MouseButtons } from "@opentui/core/testing";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";

const FRUIT = ["Apple", "Banana", "Cherry"].map((label) => ({ value: label.toLowerCase(), label }));
const LINES = Array.from({ length: 30 }, (_, index) => ({ value: index, label: `Line ${index}` }));
/** A press this long on the trigger may choose the item it ends on. */
const HELD_MS = 400;

type AppProps = ComponentProps<typeof SelectApp>;

/** The app with its select opened by a click, the mouse still on the trigger. */
async function drawOpen(props: AppProps = {}) {
	const select = await drawSelect(SelectApp, props);
	await select.click("trigger");
	select.log.length = 0;
	return select;
}

describe("Select.Item", () => {
	describe("under the moving mouse", () => {
		it("is highlighted and has focus, and only it", async () => {
			const { hover, highlighted, focused } = await drawOpen();
			await hover("item Banana");
			expect(highlighted()).toEqual(["Banana"]);
			expect(focused()).toBe("item Banana");
			await hover("item Cherry");
			expect(highlighted()).toEqual(["Cherry"]);
			expect(focused()).toBe("item Cherry");
		});

		it("isn't highlighted with `highlightItemOnHover={false}`, and a click still chooses it", async () => {
			const { hover, click, highlighted, label } = await drawOpen({
				root: { highlightItemOnHover: false },
			});
			await hover("item Banana");
			await hover("item Cherry");
			expect(highlighted()).toEqual([]);
			await click("item Cherry");
			expect(label()).toBe("cherry");
		});

		it("leaves the keys' highlight with `highlightItemOnHover={false}`, also once it is gone", async () => {
			const { hover, press, highlighted, focused } = await drawOpen({
				root: { highlightItemOnHover: false },
			});
			await press("Down");
			await hover("item Banana");
			await hover("page", 30);
			expect(highlighted()).toEqual(["Apple"]);
			expect(focused()).toBe("item Apple");
		});

		it("loses the highlight as the mouse leaves the list, and Enter then chooses nothing", async () => {
			const { log, hover, press, highlighted, listed, focused } = await drawOpen();
			await hover("item Banana");
			await hover("page", 30);
			expect(highlighted()).toEqual([]);
			expect(focused()).toBe("popup");
			await press("Enter");
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});

		it("hands the highlight to the next one without a moment between", async () => {
			const told: unknown[] = [];
			const { hover, highlighted } = await drawOpen({
				root: { onItemHighlighted: (value) => void told.push(value) },
			});
			await hover("item Apple", 3);
			await hover("item Banana", 3);
			await hover("item Banana", 12);
			await hover("item Cherry", 0);
			expect(highlighted()).toEqual(["Cherry"]);
			expect(told).toEqual(["apple", "banana", "cherry"]);
		});

		it("hands focus to the next one, not to the popup between", async () => {
			const heard: string[] = [];
			const { hover, focused } = await drawOpen({
				popup: { onFocus: () => void heard.push("popup") },
			});
			await hover("item Apple");
			heard.length = 0;
			await hover("item Banana");
			expect(focused()).toBe("item Banana");
			expect(heard).toEqual([]);
		});

		it("takes no focus from another control in the popup as the mouse leaves the list", async () => {
			const { hover, focus, focused, highlighted } = await drawOpen({ popupButton: true });
			await hover("item Banana");
			await focus("clear all");
			await hover("page", 30);
			expect(focused()).toBe("clear all");
			expect(highlighted()).toEqual([]);
		});

		it("leaves the highlight to the keys once they moved it, as the mouse goes away", async () => {
			const { hover, press, highlighted, focused } = await drawOpen();
			await hover("item Apple");
			await press("Down");
			await hover("page", 30);
			expect(highlighted()).toEqual(["Banana"]);
			expect(focused()).toBe("item Banana");
		});

		it("is where the keys go on from, and the mouse takes the highlight back after them", async () => {
			const { hover, press, highlighted, label } = await drawOpen();
			await hover("item Apple");
			await press("Down");
			expect(highlighted()).toEqual(["Banana"]);
			await hover("item Apple", 2);
			expect(highlighted()).toEqual(["Apple"]);
			await hover("item Cherry");
			await press("Enter");
			expect(label()).toBe("cherry");
		});

		it("doesn't take the keys' highlight when they scroll the list under a mouse at rest", async () => {
			const { hover, press, highlighted, listed } = await drawOpen({
				items: LINES,
				list: { maxHeight: 4 },
			});
			await hover("item Line 2");
			for (let i = 0; i < 6; i++) {
				await press("Down");
			}
			expect(highlighted()).toEqual(["Line 8"]);
			expect(listed()?.[0]).toBe("Line 5");
		});

		it("doesn't scroll the list when the item is cut off at its edge", async () => {
			const { hover, highlighted, listed } = await drawOpen({
				items: LINES.map((item) => ({ ...item, props: { height: 2, flexShrink: 0 } })),
				list: { height: 5 },
			});
			expect(listed()).toEqual(["Line 0", "Line 1", "Line 2"]);
			await hover("item Line 2", 3);
			expect(highlighted()).toEqual(["Line 2"]);
			expect(listed()?.[0]).toBe("Line 0");
		});
	});

	describe("a click", () => {
		it("runs the item's own press handler once", async () => {
			const pressed: string[] = [];
			const { click, label } = await drawOpen({
				items: FRUIT.map((item) => ({
					...item,
					props: { onPress: () => void pressed.push(item.label) },
				})),
			});
			await click("item Banana");
			expect(pressed).toEqual(["Banana"]);
			expect(label()).toBe("banana");
		});

		it("chooses nothing once the item's own handler prevents it, and leaves the popup open", async () => {
			const { log, click, listed, chosen } = await drawOpen({
				items: FRUIT.map((item) => ({
					...item,
					props: { onPress: (event: SohedraEvent<object>) => event.preventSohedraHandler() },
				})),
			});
			await click("item Banana");
			expect(listed()).not.toBeNull();
			expect(chosen()).toEqual([]);
			expect(log).toEqual([]);
		});

		it("finds focus on the item, both as it is released and as it is pressed", async () => {
			const seen: (string | null)[] = [];
			const select = await drawSelect(SelectApp, {
				items: FRUIT.map((item) => ({
					...item,
					props: {
						onMouseUp: () => void seen.push(select.focused()),
						onPress: () => void seen.push(select.focused()),
					},
				})),
			});
			await select.click("trigger");
			seen.length = 0;
			await select.click("item Cherry");
			expect(seen).toEqual(["item Cherry", "item Cherry"]);
		});

		it("with the right button chooses nothing and leaves the popup open", async () => {
			const { log, act, mouse, boxOf, listed } = await drawOpen();
			const [x, y] = boxOf("item Banana");
			await act(() => mouse.click(x, y, MouseButtons.RIGHT));
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});

		it("on a disabled item chooses nothing, runs no handler and leaves the popup open", async () => {
			const pressed: string[] = [];
			const { log, click, listed } = await drawOpen({
				items: FRUIT.map((item) => ({
					...item,
					props: { disabled: true, onPress: () => void pressed.push(item.label) },
				})),
			});
			await click("item Banana");
			expect(listed()).not.toBeNull();
			expect(pressed).toEqual([]);
			expect(log).toEqual([]);
		});

		it("that is dragged onto another item chooses that one", async () => {
			const { log, act, mouse, boxOf, highlighted } = await drawOpen();
			const [x, y] = boxOf("item Apple");
			await act(() => mouse.pressDown(x + 3, y));
			await act(() => mouse.moveTo(x + 3, y + 1));
			expect(highlighted()).toEqual(["Banana"]);
			await act(() => mouse.release(x + 3, y + 1));
			expect(log).toEqual(['"banana":item-press', "false:item-press"]);
		});

		it("that ends beside the item it began on chooses nothing", async () => {
			const { log, act, mouse, boxOf, listed } = await drawOpen();
			const [x, y, width] = boxOf("item Apple");
			await act(() => mouse.pressDown(x + 3, y));
			await act(() => mouse.moveTo(x + width + 5, y));
			await act(() => mouse.release(x + width + 5, y));
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});
	});

	describe("a button in an item", () => {
		it("hears its click before the item does", async () => {
			const { log, click, label } = await drawOpen({ removable: true });
			await click("remove Banana");
			expect(log).toEqual(["removed:Banana", '"banana":item-press', "false:item-press"]);
			expect(label()).toBe("banana");
		});

		it.each(["Enter", "Space"] as const)("hears %s before the item does", async (key) => {
			const { log, focus, press, label } = await drawOpen({ removable: true });
			await focus("remove Banana");
			await press(key);
			expect(log).toEqual(["removed:Banana", '"banana":item-press', "false:item-press"]);
			expect(label()).toBe("banana");
		});

		it("also hears one during which the mouse moves in it", async () => {
			const { log, act, mouse, boxOf } = await drawOpen({ removable: true });
			const [x, y] = boxOf("remove Banana");
			await act(() => mouse.pressDown(x, y));
			await act(() => mouse.moveTo(x + 1, y));
			await act(() => mouse.release(x + 1, y));
			expect(log).toEqual(["removed:Banana", '"banana":item-press', "false:item-press"]);
		});

		it("can keep the click from the item, which then isn't chosen", async () => {
			const { log, click, listed } = await drawOpen({
				removable: true,
				items: FRUIT.map((item) => ({
					...item,
					props: { onPress: (event: SohedraEvent<object>) => event.preventSohedraHandler() },
				})),
			});
			await click("remove Banana");
			expect(log).toEqual(["removed:Banana"]);
			expect(listed()).not.toBeNull();
		});

		it("isn't pressed by a press that is dragged from it to another item, which is chosen", async () => {
			const { log, act, mouse, boxOf, highlighted } = await drawOpen({ removable: true });
			const [x, y] = boxOf("remove Apple");
			await act(() => mouse.pressDown(x + 1, y));
			await act(() => mouse.moveTo(x + 1, y + 2));
			expect(highlighted()).toEqual(["Cherry [x]"]);
			await act(() => mouse.release(x + 1, y + 2));
			expect(log).toEqual(['"cherry":item-press', "false:item-press"]);
		});
	});

	describe("a press on the trigger, held", () => {
		/**
		 * The app, the main button going down on its trigger, and then dragged by `drag` to the item in row
		 * `row` of the popup, which comes right below the trigger.
		 */
		async function drawHeld(props: AppProps = {}) {
			const select = await drawSelect(SelectApp, props);
			const { act, mouse, boxOf } = select;
			const [x, y, , height] = boxOf("trigger");
			await act(() => mouse.pressDown(x + 2, y + 1));
			const rowOf = (row: number) => [x + 4, y + height + 1 + row] as const;
			return {
				...select,
				drag: async (row: number) => {
					for (let i = 0; i <= row; i++) {
						await act(() => mouse.moveTo(...rowOf(i)));
					}
				},
				release: (row: number) => act(() => mouse.release(...rowOf(row))),
				hold: () => act(() => new Promise((resolve) => setTimeout(resolve, HELD_MS + 50))),
			};
		}

		it("and released on an item later chooses it", async () => {
			const { drag, hold, release, label, listed, highlighted } = await drawHeld();
			await drag(1);
			expect(highlighted()).toEqual(["Banana"]);
			await hold();
			await release(1);
			expect(label()).toBe("banana");
			expect(listed()).toBeNull();
		});

		it("and dragged over a few items chooses the one it is released on at once", async () => {
			const { drag, release, label } = await drawHeld();
			await drag(2);
			await release(2);
			expect(label()).toBe("cherry");
		});

		it("and released on an item runs its handler once, and the arrows go on from it", async () => {
			const pressed: string[] = [];
			const { drag, hold, release, press, focused, highlighted } = await drawHeld({
				root: { multiple: true, highlightItemOnHover: false },
				items: FRUIT.map((item) => ({
					...item,
					props: { onPress: () => void pressed.push(item.label) },
				})),
			});
			await drag(1);
			await hold();
			await release(1);
			expect(pressed).toEqual(["Banana"]);
			expect(focused()).toBe("item Banana");
			await press("Down");
			expect(highlighted()).toEqual(["Cherry"]);
		});

		it("and released outside takes the opening back", async () => {
			const { log, act, mouse } = await drawHeld();
			await act(() => mouse.moveTo(35, 18));
			await act(() => mouse.release(35, 18));
			expect(log).toEqual(["true:trigger-press", "false:cancel-open"]);
		});

		it("and released on a disabled item chooses nothing and leaves the popup open", async () => {
			const { log, drag, hold, release, listed } = await drawHeld({
				items: FRUIT.map((item) => ({ ...item, props: { disabled: true } })),
			});
			await drag(1);
			await hold();
			await release(1);
			expect(listed()).not.toBeNull();
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("and dragged along its row onto an item chooses it only after a moment", async () => {
			const beside = { positioner: { side: "right", align: "start", sideOffset: 1 } } as const;
			for (const { isHeld, chosen } of [
				{ isHeld: false, chosen: "Pick one" },
				{ isHeld: true, chosen: "apple" },
			]) {
				const { act, mouse, boxOf, hold, label } = await drawHeld(beside);
				const [x, y] = boxOf("item Apple");
				await act(() => mouse.moveTo(x + 3, y));
				if (isHeld) {
					await hold();
				}
				await act(() => mouse.release(x + 3, y));
				expect(label()).toBe(chosen);
			}
		});

		it("and released outside after the select closed and opened again leaves that open", async () => {
			const { log, act, mouse, press, listed } = await drawHeld();
			await press("Escape");
			await press("Down");
			log.length = 0;
			await act(() => mouse.release(35, 18));
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});

		it("and moved a cell within the trigger leaves the select open", async () => {
			const { act, mouse, boxOf, listed } = await drawHeld();
			const [x, y] = boxOf("trigger");
			await act(() => mouse.moveTo(x + 3, y + 1));
			await act(() => mouse.release(x + 3, y + 1));
			expect(listed()).not.toBeNull();
		});
	});

	it("isn't closed by a button that goes up elsewhere after a fast click opened the select", async () => {
		const { log, act, mouse, press, click, listed } = await drawOpen();
		await act(() => mouse.release(35, 18));
		expect(listed()).not.toBeNull();
		await press("Escape");
		await click("trigger");
		log.length = 0;
		await act(() => mouse.release(35, 18));
		expect(listed()).not.toBeNull();
		expect(log).toEqual([]);
	});
});
