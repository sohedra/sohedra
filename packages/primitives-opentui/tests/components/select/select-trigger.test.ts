import { MouseButtons } from "@opentui/core/testing";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectClearable from "./fixtures/select-clearable.svelte";
import SelectEnabledInEffect from "./fixtures/select-enabled-in-effect.svelte";
import SelectPlaced from "./fixtures/select-placed.svelte";

const FRUIT = ["Apple", "Banana", "Cherry"].map((label) => ({ value: label.toLowerCase(), label }));
const LINES = Array.from({ length: 30 }, (_, index) => ({ value: index, label: `Line ${index}` }));
const isOff = { props: { disabled: true } };

describe("Select.Trigger", () => {
	describe("a click", () => {
		it("on an open select's trigger closes it, and it stays closed", async () => {
			const { log, click, listed, focused } = await drawSelect(SelectApp, {});
			await click("trigger");
			expect(listed()).toEqual(["Apple", "Banana", "Cherry"]);
			await click("trigger");
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect(log).toEqual(["true:trigger-press", "false:trigger-press"]);
		});

		it("on it once it moved while the select is open closes that", async () => {
			const reasons: string[] = [];
			const { props, act, click, listed } = await drawSelect(SelectPlaced, {
				root: { onOpenChange: (_, { reason }) => void reasons.push(reason) },
			});
			await click("trigger");
			props.left = 2;
			await act();
			await click("trigger");
			expect(listed()).toBeNull();
			expect(reasons).toEqual(["trigger-press", "trigger-press"]);
		});

		it("without a value highlights nothing, and the first arrow then highlights the first item", async () => {
			const { click, press, highlighted, focused } = await drawSelect(SelectApp, {});
			await click("trigger");
			expect(highlighted()).toEqual([]);
			expect(focused()).toBe("popup");
			await press("Down");
			expect(highlighted()).toEqual(["Apple"]);
			expect(focused()).toBe("item Apple");
		});

		it("with a value highlights the chosen item", async () => {
			const { click, highlighted, chosen } = await drawSelect(SelectApp, { value: "banana" });
			await click("trigger");
			expect(highlighted()).toEqual(["Banana"]);
			expect(chosen()).toEqual(["Banana"]);
		});

		it("as quick as can be highlights the chosen item too", async () => {
			const { act, mouse, highlighted, focused } = await drawSelect(SelectApp, {
				value: "banana",
			});
			await act(async () => {
				await mouse.pressDown(2, 2);
				await mouse.release(2, 2);
			});
			expect(highlighted()).toEqual(["Banana"]);
			expect(focused()).toBe("item Banana");
		});

		it("with the right button does nothing", async () => {
			const { log, act, mouse, boxOf, listed } = await drawSelect(SelectApp, {});
			const [x, y] = boxOf("trigger");
			await act(() => mouse.click(x + 1, y + 1, MouseButtons.RIGHT));
			expect(listed()).toBeNull();
			expect(log).toEqual([]);
		});

		it("that begins beside the trigger and ends on it opens nothing", async () => {
			const { log, act, mouse, boxOf, listed } = await drawSelect(SelectApp, {});
			const [x, y, width] = boxOf("trigger");
			await act(() => mouse.pressDown(x + width + 4, y + 1));
			await act(() => mouse.moveTo(x + 1, y + 1));
			await act(() => mouse.release(x + 1, y + 1));
			expect(listed()).toBeNull();
			expect(log).toEqual([]);
		});

		it("runs the app's own mouse handler first, which can keep the select closed", async () => {
			let isKeptClosed = true;
			const { log, click, listed } = await drawSelect(SelectApp, {
				trigger: {
					onMouseDown: (event: SohedraEvent<object>) => {
						if (isKeptClosed) {
							event.preventSohedraHandler();
						}
					},
				},
			});
			await click("trigger");
			expect(listed()).toBeNull();
			expect(log).toEqual([]);
			isKeptClosed = false;
			await click("trigger");
			expect(listed()).not.toBeNull();
		});

		it("on it once an arrow opened the select leaves that open, and the next one closes it", async () => {
			const { focus, press, click, listed } = await drawSelect(SelectApp, {});
			await focus("trigger");
			await press("Down");
			await click("trigger");
			expect(listed()).not.toBeNull();
			await click("trigger");
			expect(listed()).toBeNull();
		});
	});

	describe("a button in it", () => {
		it("hears its click, as the trigger does", async () => {
			const { log, click, label, listed } = await drawSelect(SelectClearable, {});
			await click("clear");
			expect(log).toEqual(["true:trigger-press", "cleared"]);
			expect(label()).toContain("Any");
			expect(listed()).toEqual(["gala", "fuji"]);
		});

		it("also hears one during which the mouse moves in it", async () => {
			const { log, act, mouse, boxOf } = await drawSelect(SelectClearable, {});
			const [x, y] = boxOf("clear");
			await act(() => mouse.pressDown(x, y));
			await act(() => mouse.moveTo(x + 1, y));
			await act(() => mouse.release(x + 1, y));
			expect(log).toEqual(["true:trigger-press", "cleared"]);
		});

		it("isn't pressed by a press that is dragged from it to an item, which is chosen", async () => {
			const { log, act, mouse, boxOf, label } = await drawSelect(SelectClearable, {});
			const [x, y] = boxOf("clear");
			const [itemX, itemY] = [boxOf("trigger")[0] + 1, y + 2];
			await act(() => mouse.pressDown(x + 1, y));
			for (const row of [y + 1, itemY]) {
				await act(() => mouse.moveTo(itemX, row));
			}
			await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
			await act(() => mouse.release(itemX, itemY));
			expect(label()).toContain("fuji");
			expect(log).toEqual(["true:trigger-press", "false:item-press"]);
		});

		it("takes the opening back when a press on it is released outside", async () => {
			const { log, act, mouse, boxOf } = await drawSelect(SelectClearable, {});
			const [x, y] = boxOf("clear");
			await act(() => mouse.pressDown(x + 1, y));
			await act(() => mouse.moveTo(35, 18));
			await act(() => mouse.release(35, 18));
			expect(log).toEqual(["true:trigger-press", "false:cancel-open"]);
		});
	});

	describe("a key", () => {
		it.each(["Enter", "Space"] as const)(
			"%s opens on the first item and chooses nothing",
			async (key) => {
				const { log, focus, press, highlighted, chosen, focused } = await drawSelect(SelectApp, {});
				await focus("trigger");
				await press(key);
				expect(highlighted()).toEqual(["Apple"]);
				expect(focused()).toBe("item Apple");
				expect(chosen()).toEqual([]);
				expect(log).toEqual(["true:trigger-press"]);
			},
		);

		it("Enter runs the app's own press handler first, which can keep the select closed", async () => {
			const { log, focus, press, listed } = await drawSelect(SelectApp, {
				trigger: { onPress: (event: SohedraEvent<object>) => event.preventSohedraHandler() },
			});
			await focus("trigger");
			await press("Enter");
			expect(listed()).toBeNull();
			expect(log).toEqual([]);
		});

		it("Enter held down opens the select and doesn't choose", async () => {
			const { log, setup, act, focus, highlighted } = await drawSelect(SelectApp, {});
			await focus("trigger");
			// The kitty protocol tells a repeat (`:2`) from a press (`:1`).
			for (const kind of [1, 2, 2, 2]) {
				await act(() => setup.renderer.stdin.emit("data", Buffer.from(`\x1b[13;1:${kind}u`)));
			}
			expect(highlighted()).toEqual(["Apple"]);
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("ArrowUp opens on the last item, scrolled into view", async () => {
			const { log, focus, press, highlighted, focused } = await drawSelect(SelectApp, {
				items: LINES,
				list: { maxHeight: 5 },
			});
			await focus("trigger");
			await press("Up");
			expect(highlighted()).toEqual(["Line 29"]);
			expect(focused()).toBe("item Line 29");
			expect(log).toEqual(["true:list-navigation"]);
		});

		it.each(["Up", "Down"] as const)("Arrow%s opens on the chosen item", async (key) => {
			const { focus, press, highlighted, focused } = await drawSelect(SelectApp, {
				value: "banana",
			});
			await focus("trigger");
			await press(key);
			expect(highlighted()).toEqual(["Banana"]);
			expect(focused()).toBe("item Banana");
		});

		it("opens past a disabled first item", async () => {
			const { focus, press, highlighted } = await drawSelect(SelectApp, {
				items: [{ ...FRUIT[0]!, ...isOff }, FRUIT[1]!, FRUIT[2]!],
			});
			await focus("trigger");
			await press("Down");
			expect(highlighted()).toEqual(["Banana"]);
		});

		it("ArrowUp isn't repeated by a later click", async () => {
			const { props, focus, press, click, highlighted, focused } = await drawSelect(SelectApp, {
				value: "banana",
			});
			await focus("trigger");
			await press("Up");
			await press("Escape");
			props.value = null;
			await click("trigger");
			expect(highlighted()).toEqual([]);
			expect(focused()).toBe("popup");
		});
	});

	it("opens afresh after Escape, without the last highlight", async () => {
		const { click, press, listed, highlighted } = await drawSelect(SelectApp, {});
		await click("trigger");
		await press("Down");
		await press("Down");
		expect(highlighted()).toEqual(["Banana"]);
		await press("Escape");
		expect(listed()).toBeNull();
		await click("trigger");
		expect(listed()).not.toBeNull();
		expect(highlighted()).toEqual([]);
	});

	it("opens a select without items, whose keys do nothing and lose no focus", async () => {
		const { log, focus, press, listed, focused } = await drawSelect(SelectApp, { items: [] });
		await focus("trigger");
		await press("Enter");
		expect(listed()).toEqual([]);
		const at = focused();
		for (const key of ["Down", "Up", "Home", "End", "Enter", "Space"] as const) {
			await press(key);
		}
		expect(listed()).toEqual([]);
		expect(focused()).toBe(at);
		expect(at).toBe("popup");
		expect(log).toEqual(["true:trigger-press"]);
	});

	it("chooses nothing from a select whose items are all disabled, and keeps focus in it", async () => {
		const { log, focus, press, click, listed, focused } = await drawSelect(SelectApp, {
			items: FRUIT.map((item) => ({ ...item, ...isOff })),
		});
		await focus("trigger");
		await press("Enter");
		for (const key of ["Down", "Enter", "Space"] as const) {
			await press(key);
		}
		await click("item Cherry");
		expect(listed()).not.toBeNull();
		expect(focused()).toMatch(/^(popup|item .*)$/);
		expect(log).toEqual(["true:trigger-press"]);
	});

	describe("while disabled", () => {
		it.each([
			{ name: "by the Root", props: { root: { disabled: true } } },
			{ name: "alone", props: { trigger: { disabled: true } } },
		])("$name, opens on no click or key and tells the app nothing", async ({ props }) => {
			const { log, click, focus, press, type, listed } = await drawSelect(SelectApp, props);
			await click("trigger");
			await focus("trigger");
			await press("Enter");
			await press("Down");
			await type("b");
			expect(listed()).toBeNull();
			expect(log).toEqual([]);
		});

		it("is passed over by Tab", async () => {
			const { props, focus, press, focused } = await drawSelect(SelectApp, {
				trigger: { disabled: true },
			});
			await focus("before");
			await press("Tab");
			expect(focused()).toBe("after");
			props.trigger = {};
			props.root = { disabled: true };
			await press("Tab", { shift: true });
			expect(focused()).toBe("before");
		});

		it("opens again once it is enabled", async () => {
			const { props, act, click, listed } = await drawSelect(SelectApp, {
				root: { disabled: true },
			});
			props.root = { disabled: false };
			await act();
			await click("trigger");
			expect(listed()).toEqual(["Apple", "Banana", "Cherry"]);
		});

		it("is enabled by the time an effect of the app hears of it in the same update", async () => {
			const { props, act, focused } = await drawSelect(SelectEnabledInEffect, {
				isLoading: true,
			});
			expect(focused()).toBeNull();
			props.isLoading = false;
			await act();
			expect(focused()).toBe("trigger");
		});
	});
});
