import { MouseButtons } from "@opentui/core/testing";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxScrollingChips from "./fixtures/combobox-scrolling-chips.svelte";

const prevent = (event: SohedraEvent<object>) => event.preventSohedraHandler();

/** The combobox with a chip for each of its values, and focus on its input. */
async function drawChips({ root, ...props }: AppProps = {}) {
	const combobox = await drawCombobox({
		chips: true,
		...props,
		root: { multiple: true, defaultValue: ["Apple", "Banana", "Cherry"], ...root },
	});
	await combobox.focus(props.inside ? "trigger" : "input");
	return {
		...combobox,
		/** The names on the chips. */
		chipped: () =>
			["Apple", "Banana", "Cherry"].filter((name) => combobox.find(`chip ${name}`) !== undefined),
	};
}

describe("Combobox.Chip", () => {
	it("takes focus with an arrow from the start of the text, and gives it back past the last", async () => {
		const { press, type, focused } = await drawChips();
		await type("a");
		await press("Left");
		expect(focused()).toBe("input");
		await press("Left");
		expect(focused()).toBe("chip Cherry");
		await press("Left");
		expect(focused()).toBe("chip Banana");
		await press("Right");
		await press("Right");
		expect(focused()).toBe("input");
	});

	it("is reached and left with the mirrored arrows right to left", async () => {
		const { press, focused } = await drawChips({ direction: "rtl" });
		await press("Right");
		await press("Right");
		expect(focused()).toBe("chip Banana");
		await press("Left");
		expect(focused()).toBe("chip Cherry");
		await press("Left");
		expect(focused()).toBe("input");
	});

	it("is reached in the order shown, also once the app changes that", async () => {
		const { props, act, press, focused } = await drawChips({ value: ["Apple", "Banana"] });
		props.value = ["Banana", "Apple"];
		await act();
		await press("Left");
		expect(focused()).toBe("chip Apple");
		await press("Left");
		expect(focused()).toBe("chip Banana");
	});

	it("gives focus to the input from the first one too", async () => {
		const { press, focused, focus } = await drawChips();
		await focus("chip Apple");
		await press("Left");
		expect(focused()).toBe("input");
	});

	it.each(["Back", "Delete"] as const)("goes with %s, and the next one has focus", async (key) => {
		const { log, keys, act, press, focus, focused, chipped } = await drawChips();
		const erase = () => (key === "Back" ? press("Back") : act(() => keys.pressKey("DELETE")));
		await focus("chip Banana");
		await erase();
		expect(chipped()).toEqual(["Apple", "Cherry"]);
		expect(focused()).toBe("chip Cherry");
		await erase();
		expect(focused()).toBe("chip Apple");
		await erase();
		expect(chipped()).toEqual([]);
		expect(focused()).toBe("input");
		expect(log).toEqual(['["Apple","Cherry"]:none', '["Apple"]:none', "[]:none"]);
	});

	it("goes with Backspace in the empty input, the last one first, which a text keeps", async () => {
		const { type, press, chipped, focused } = await drawChips();
		await type("a");
		await press("Back");
		expect(chipped()).toEqual(["Apple", "Banana", "Cherry"]);
		await press("Back");
		expect(chipped()).toEqual(["Apple", "Banana"]);
		expect(focused()).toBe("input");
	});

	it("goes with Backspace after focus went to it and back", async () => {
		const { press, chipped, click } = await drawChips();
		await press("Left");
		await press("Right");
		await press("Back");
		expect(chipped()).toEqual(["Apple", "Banana"]);
		await press("Left");
		await click("input");
		await press("Back");
		expect(chipped()).toEqual(["Apple"]);
	});

	it.each(["Down", "Up"] as const)(
		"opens the list with an arrow %s, and focus goes to the input",
		async (key) => {
			const { log, press, focused, names } = await drawChips();
			await press("Left");
			await press(key);
			expect(focused()).toBe("input");
			expect(names()).not.toBeNull();
			expect(log).toEqual(["true:list-navigation"]);
		},
	);

	it("gives an input in the popup the focus as an arrow opens that, whatever `initialFocus` says", async () => {
		const { press, focus, focused, names } = await drawChips({
			inside: true,
			popup: { initialFocus: false },
		});
		await focus("chip Apple");
		await press("Down");
		expect(names()).not.toBeNull();
		expect(focused()).toBe("input");
	});

	it("hands the input what is typed, and only focus with Enter or a Space", async () => {
		const { press, type, focused, text } = await drawChips();
		for (const key of ["Enter", "Space"] as const) {
			await press("Left");
			await press(key);
			expect(focused()).toBe("input");
			expect(text()).toBe("");
		}
		await press("Left");
		await type("ba");
		expect(focused()).toBe("input");
		expect(text()).toBe("ba");
	});

	it.each(["ctrl", "meta"])("keeps focus for a key with %s, which is the app's", async (held) => {
		const { press, keys, act, focused, text } = await drawChips();
		await press("Left");
		await act(() => keys.pressKey("b", { [held]: true }));
		expect(focused()).toBe("chip Cherry");
		expect(text()).toBe("");
	});

	it("closes the open list as it takes focus, and is no stop for Tab", async () => {
		const { log, press, focused, names } = await drawChips();
		await press("Down");
		await press("Left");
		expect(focused()).toBe("chip Cherry");
		expect(names()).toBeNull();
		expect(log).toEqual(["true:list-navigation", "false:focus-out"]);
		await press("Right");
		await press("Tab", { shift: true });
		expect(focused()).toBe("before");
	});

	it("gives the input focus and opens the list as it is pressed", async () => {
		const { log, click, focus, focused, names, chipped } = await drawChips();
		await focus("after");
		await click("chip Banana");
		expect(focused()).toBe("input");
		expect(names()).not.toBeNull();
		expect(chipped()).toHaveLength(3);
		expect(log).toEqual(["true:input-press"]);
	});

	it("runs the app's own handlers first, which can keep keys and presses from it", async () => {
		const { log, press, click, focus, focused, names } = await drawChips({
			chip: { onKeyDown: prevent, onMouseDown: prevent },
		});
		await press("Left");
		await press("Back");
		await press("Left");
		expect(focused()).toBe("chip Cherry");
		await focus("after");
		await click("chip Banana");
		expect(names()).toBeNull();
		expect(log).toEqual([]);
	});
});

describe("Combobox.ChipRemove", () => {
	it("takes its chip away with a click, and the input has focus", async () => {
		const { log, click, chipped, focus, focused, names } = await drawChips();
		await focus("after");
		await click("unchip Banana", 0);
		expect(chipped()).toEqual(["Apple", "Cherry"]);
		expect(focused()).toBe("input");
		expect(names()).toBeNull();
		expect(log).toEqual(['["Apple","Cherry"]:chip-remove-press']);
	});

	it.each([{ keepMounted: false }, { keepMounted: true }])(
		"gives the trigger focus while the input is in the closed popup, keepMounted=$keepMounted",
		async ({ keepMounted }) => {
			const { click, focus, focused, names } = await drawChips({
				inside: true,
				portal: { keepMounted },
			});
			await focus("after");
			await click("unchip Banana", 0);
			expect(focused()).toBe("trigger");
			expect(names()).toBeNull();
		},
	);

	it("removes nothing once the app's own handler prevents it, or while it is disabled", async () => {
		const pressed: string[] = [];
		const { log, click, props, act } = await drawChips({ chipRemove: { onPress: prevent } });
		await click("unchip Banana", 0);
		props.chipRemove = { disabled: true, onPress: () => void pressed.push("remove") };
		await act();
		await click("unchip Banana", 0);
		expect(pressed).toEqual([]);
		expect(log).toEqual([]);
	});

	it("leaves an open list open, without the mark, and its highlight unless that was on its item", async () => {
		const { press, click, names, chosen, highlighted } = await drawChips();
		await press("Down");
		expect(highlighted()).toEqual(["Apple"]);
		await click("unchip Cherry", 0);
		expect(names()).not.toBeNull();
		expect(chosen()).toEqual(["Apple", "Banana"]);
		expect(highlighted()).toEqual(["Apple"]);
		await click("unchip Apple", 0);
		expect(highlighted()).toEqual([]);
	});
});

describe("Combobox.Chips and Combobox.InputGroup", () => {
	it.each(["chips", "group"])("open the list for a press on %s beside its parts", async (id) => {
		const { log, click, focus, focused } = await drawChips({ value: ["Apple"] });
		await focus("after");
		await click(id, id === "group" ? 29 : 6);
		expect(focused()).toBe("input");
		expect(log).toEqual(["true:input-press"]);
	});

	it.each(["chip Banana", "scroller"])(
		"open the list for a press on %s while the app scrolls the chips",
		async (id) => {
			const { log, click, focused } = await drawScreen(ComboboxScrollingChips, {});
			await click(id, id === "scroller" ? 20 : 1);
			expect([log, focused()]).toEqual([["true:input-press"], "input"]);
		},
	);

	it("ask once to open for one press, also when the app says no", async () => {
		const { log, click } = await drawChips({
			root: { onOpenChange: (_, details) => details.cancel() },
		});
		await click("chip Apple");
		expect(log).toEqual(["true:input-press"]);
	});

	it("leave a press on a button of the app between them to that", async () => {
		const { log, click, names } = await drawChips({ value: [], groupButton: true });
		await click("help", 0);
		expect(names()).toBeNull();
		expect(log).toEqual(["pressed:help"]);
	});

	it("do nothing for the right button", async () => {
		const { log, act, mouse, boxOf, focus, focused } = await drawChips();
		await focus("after");
		for (const id of ["chip Apple", "group"]) {
			const [x, y] = boxOf(id);
			await act(() => mouse.click(x, y, MouseButtons.RIGHT));
		}
		expect(focused()).toBe("after");
		expect(log).toEqual([]);
	});

	it("open the popup that the input is in, which gets focus", async () => {
		const { click, focused, names } = await drawChips({ inside: true, value: ["Apple"] });
		await click("group", 29);
		expect(names()).not.toBeNull();
		expect(focused()).toBe("input");
	});
});
