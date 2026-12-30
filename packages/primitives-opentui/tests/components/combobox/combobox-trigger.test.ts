import { MouseButtons } from "@opentui/core/testing";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const prevent = (event: SohedraEvent<object>) => event.preventSohedraHandler();

describe("Combobox.Trigger", () => {
	describe("beside the input", () => {
		it("opens the list as the mouse goes down on it, and gives the input focus", async () => {
			const { log, hold, letGo, names, focused } = await drawCombobox();
			await hold("trigger", 0);
			expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
			expect(focused()).toBe("input");
			await letGo("trigger", 0);
			expect(names()).not.toBeNull();
			expect(log).toEqual(["true:trigger-press"]);
		});

		it.each([
			{ opened: "it opened itself", open: (app: App) => app.click("trigger") },
			{ opened: "typing opened", open: (app: App) => app.type("a") },
			{ opened: "an arrow opened", open: (app: App) => app.press("Down") },
			{ opened: "a click on the input opened", open: (app: App) => app.click("input") },
		])("closes the list that $opened, and the input keeps focus", async ({ open }) => {
			const app = await drawCombobox();
			await app.focus("input");
			await open(app);
			expect(app.names()).not.toBeNull();
			expect(await app.told(() => app.click("trigger"))).toEqual(["false:trigger-press"]);
			expect(app.names()).toBeNull();
			expect(app.focused()).toBe("input");
		});

		it("is no stop for Tab", async () => {
			const { focus, press, focused } = await drawCombobox();
			await focus("input");
			await press("Tab");
			expect(focused()).toBe("after");
		});

		it("says that the input and which event opened the list", async () => {
			const seen: unknown[] = [];
			const { find, click, press, focus } = await drawCombobox({
				root: {
					onOpenChange: (_, { trigger, event }) =>
						void seen.push([trigger?.renderable === find("input"), "name" in event!]),
				},
			});
			await click("trigger");
			await click("trigger");
			await focus("input");
			await press("Down");
			expect(seen).toEqual([
				[true, false],
				[true, false],
				[true, true],
			]);
		});
	});

	describe("of a popup with the input in it", () => {
		it("opens it with a click, and the empty input has focus", async () => {
			const { log, click, listed, focused, text, highlighted } = await drawCombobox({
				inside: true,
			});
			await click("trigger");
			expect(listed()).toEqual(["Fruit", "Apple", "Banana", "Cherry"]);
			expect(focused()).toBe("input");
			expect(text()).toBe("");
			expect(highlighted()).toEqual([]);
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("closes it with the next click, and has focus itself", async () => {
			const { log, click, listed, focused } = await drawCombobox({ inside: true });
			await click("trigger");
			await click("trigger");
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect(log).toEqual(["true:trigger-press", "false:trigger-press"]);
		});

		it.each(["Enter", "Space"] as const)("opens it with %s", async (key) => {
			const { log, focus, press, focused } = await drawCombobox({ inside: true });
			await focus("trigger");
			await press(key);
			expect(log).toEqual(["true:trigger-press"]);
			expect(focused()).toBe("input");
		});

		it.each(["Down", "Up"] as const)(
			"opens it with an arrow %s, and only the next arrow highlights an item",
			async (key) => {
				const { log, focus, press, focused, highlighted } = await drawCombobox({ inside: true });
				await focus("trigger");
				await press(key);
				expect(log).toEqual(["true:list-navigation"]);
				expect(focused()).toBe("input");
				expect(highlighted()).toEqual([]);
				await press("Down");
				expect(highlighted()).toEqual(["Apple"]);
			},
		);

		it.each(["Down", "Enter"] as const)("opens it on its chosen item with %s", async (key) => {
			const { focus, press, highlighted, chosen } = await drawCombobox({
				inside: true,
				value: "Banana",
			});
			await focus("trigger");
			await press(key);
			expect(highlighted()).toEqual(["Banana"]);
			expect(chosen()).toEqual(["Banana"]);
		});

		it("gives an arrow's focus to the input when Shift+Tab came back from the open popup", async () => {
			const { log, focus, press, focused, listed } = await drawCombobox({ inside: true });
			await focus("trigger");
			await press("Enter");
			await press("Tab", { shift: true });
			expect(focused()).toBe("trigger");
			expect(listed()).not.toBeNull();
			await press("Down");
			expect(focused()).toBe("input");
			expect(log).toEqual(["true:trigger-press"]);
		});
	});

	describe("pressed and held", () => {
		it.each([{ inside: false }, { inside: true }])(
			"chooses the item the mouse is dragged onto and let go on, with inside=$inside",
			async ({ inside }) => {
				const { log, act, mouse, hold, letGo, boxOf, highlighted, names } = await drawCombobox({
					inside,
				});
				await hold("trigger", 0);
				const [x, y] = boxOf("item Banana");
				await act(() => mouse.moveTo(x + 3, y - 1));
				await act(() => mouse.moveTo(x + 3, y));
				expect(highlighted()).toEqual(["Banana"]);
				await letGo("item Banana", 3);
				expect(names()).toBeNull();
				expect(log).toEqual(["true:trigger-press", '"Banana":item-press', "false:item-press"]);
			},
		);

		it("chooses nothing when it is let go in the popup beside the items", async () => {
			const { log, act, mouse, hold, letGo, boxOf } = await drawCombobox();
			await hold("trigger", 0);
			const [x, y] = boxOf("item Banana");
			await act(() => mouse.moveTo(x + 3, y));
			await act(() => mouse.moveTo(...(boxOf("popup").slice(0, 2) as [number, number])));
			await letGo("popup", 0);
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("chooses no disabled item, and leaves the list open", async () => {
			const { log, act, mouse, hold, letGo, boxOf, names } = await drawCombobox({
				itemProps: () => ({ disabled: true }),
			});
			await hold("trigger", 0);
			const [x, y] = boxOf("item Banana");
			await act(() => mouse.moveTo(x + 3, y));
			await letGo("item Banana", 3);
			expect(names()).not.toBeNull();
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("takes the opening back when it is let go outside, with the input in the popup", async () => {
			const { log, act, mouse, hold } = await drawCombobox({ inside: true });
			await hold("trigger", 0);
			await act(() => mouse.moveTo(35, 18));
			await act(() => mouse.release(35, 18));
			expect(log).toEqual(["true:trigger-press", "false:cancel-open"]);
		});

		it("leaves the list open when it is let go outside, with the input beside it", async () => {
			const { log, act, mouse, hold } = await drawCombobox();
			await hold("trigger", 0);
			await act(() => mouse.moveTo(35, 18));
			await act(() => mouse.release(35, 18));
			expect(log).toEqual(["true:trigger-press"]);
		});
	});

	describe("a button in it", () => {
		it.each([{ inside: false }, { inside: true }])(
			"hears its click, as the trigger does, inside=$inside",
			async ({ inside }) => {
				const { log, click, focused } = await drawCombobox({ inside, triggerButton: true });
				await click("info");
				expect(log).toEqual(["true:trigger-press", "pressed:info"]);
				expect(focused()).toBe("input");
			},
		);

		it("isn't pressed by a press that is dragged from it to an item, which is chosen", async () => {
			const { log, act, mouse, hold, letGo, boxOf } = await drawCombobox({ triggerButton: true });
			await hold("info");
			const [x, y] = boxOf("item Banana");
			await act(() => mouse.moveTo(x + 3, y - 1));
			await act(() => mouse.moveTo(x + 3, y));
			await letGo("item Banana", 3);
			expect(log).toEqual(["true:trigger-press", '"Banana":item-press', "false:item-press"]);
		});
	});

	it("takes focus itself once the input beside it is gone", async () => {
		const { props, act, click, press, focused, names } = await drawCombobox({ hasInput: false });
		await click("trigger", 0);
		expect(names()).not.toBeNull();
		await press("Escape");
		props.hasInput = true;
		await act();
		await click("trigger", 0);
		expect(focused()).toBe("input");
		await press("Escape");
		props.hasInput = false;
		await act();
		await click("trigger", 0);
		expect(focused()).toBe("trigger");
	});

	it("does nothing for the right button, or for a press that began elsewhere", async () => {
		const { log, act, mouse, boxOf, focused } = await drawCombobox();
		const [x, y] = boxOf("trigger");
		await act(() => mouse.click(x, y, MouseButtons.RIGHT));
		expect(focused()).toBeNull();
		await act(() => mouse.pressDown(35, 18));
		await act(() => mouse.moveTo(x, y));
		await act(() => mouse.release(x, y));
		expect(log).toEqual([]);
	});

	it("runs the app's own handlers first, which can keep the popup closed", async () => {
		const { log, props, act, click, focus, press } = await drawCombobox({
			inside: true,
			trigger: { onMouseDown: prevent, onPress: prevent },
		});
		await click("trigger");
		await focus("trigger");
		await press("Enter");
		expect(log).toEqual([]);
		props.trigger = {};
		await act();
		await press("Enter");
		expect(log).toEqual(["true:trigger-press"]);
	});

	it.each([
		{ name: "by the Root", props: { root: { disabled: true } } },
		{ name: "alone", props: { trigger: { disabled: true } } },
	])("does nothing while it is disabled $name", async ({ props }) => {
		const { log, click, focus, press, type, focused } = await drawCombobox({
			inside: true,
			...props,
		} as AppProps);
		await click("trigger");
		await focus("trigger");
		await press("Enter");
		await press("Down");
		await type("b");
		expect(log).toEqual([]);
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("after");
	});

	it("leaves an input beside it usable while it is disabled alone", async () => {
		const { log, click, names, focused } = await drawCombobox({ trigger: { disabled: true } });
		await click("trigger");
		expect(focused()).toBeNull();
		expect(names()).toBeNull();
		await click("input");
		expect(names()).not.toBeNull();
		expect(log).toEqual(["true:input-press"]);
	});
});

type App = Awaited<ReturnType<typeof drawCombobox>>;
