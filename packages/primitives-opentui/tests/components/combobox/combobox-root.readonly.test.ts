import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const PLACES = [{ inside: false }, { inside: true }];
const several: AppProps = {
	chips: true,
	root: { multiple: true, defaultValue: ["Apple", "Banana"] },
};

describe("Combobox.Root", () => {
	describe("while it is read-only", () => {
		it.each(PLACES)(
			"opens and is browsed, and nothing is chosen, inside=$inside",
			async (props) => {
				const { log, click, press, highlighted, names, chosen } = await drawCombobox({
					...props,
					value: "Apple",
					root: { readOnly: true },
				});
				await click("trigger", 0);
				await press("Down");
				expect(highlighted()).toEqual(["Banana"]);
				await press("Enter");
				await press("Space");
				await click("item Cherry");
				expect(names()).not.toBeNull();
				expect(chosen()).toEqual(["Apple"]);
				expect(log).toEqual(["true:trigger-press"]);
			},
		);

		it("keeps its text, whatever is typed, pasted or erased", async () => {
			const { log, focus, type, press, keys, act, text, click } = await drawCombobox({
				value: "Apple",
				root: { readOnly: true },
			});
			await focus("input");
			await type("x");
			await act(() => keys.pasteBracketedText("yz"));
			await press("Back");
			await press("Escape");
			await click("clear", 0);
			expect(text()).toBe("Apple");
			expect(log).toEqual([]);
		});

		it("keeps its chips", async () => {
			const { log, click, focus, focused, press, find } = await drawCombobox({
				...several,
				root: { ...several.root, readOnly: true },
			});
			await click("unchip Apple", 0);
			await focus("input");
			await press("Back");
			await press("Left");
			await focus("chip Banana");
			for (const key of ["Back", "Enter", "Down"] as const) {
				await press(key);
			}
			expect(focused()).toBe("chip Banana");
			expect(find("chip Apple")).toBeDefined();
			expect(find("chip Banana")).toBeDefined();
			expect(log).toEqual([]);
		});
	});

	describe("while it is disabled", () => {
		it("does nothing for a click on any of its parts, or a key", async () => {
			const { log, click, focus, press, names } = await drawCombobox({
				...several,
				root: { ...several.root, disabled: true },
			});
			for (const id of ["input", "trigger", "clear", "unchip Apple", "chip Apple"]) {
				await click(id, 0);
			}
			await click("group", 29);
			await focus("input");
			await press("Down");
			expect(names()).toBeNull();
			expect(log).toEqual([]);
		});

		it("is passed over by Tab, and works once it is enabled", async () => {
			const { props, act, focus, press, focused, click, names } = await drawCombobox({
				root: { disabled: true },
			});
			await focus("before");
			await press("Tab");
			expect(focused()).toBe("after");
			props.root = {};
			await act();
			await press("Tab", { shift: true });
			expect(focused()).toBe("input");
			await click("input");
			expect(names()).not.toBeNull();
		});

		it("takes no item of a popup the app holds open, and runs none of their handlers", async () => {
			const pressed: string[] = [];
			const { log, click, hover, highlighted } = await drawCombobox({
				open: true,
				root: { disabled: true },
				itemProps: (name) => ({ onPress: () => void pressed.push(name) }),
			});
			await hover("item Banana");
			await click("item Banana");
			expect(highlighted()).toEqual([]);
			expect(pressed).toEqual([]);
			expect(log).toEqual([]);
		});
	});
});
