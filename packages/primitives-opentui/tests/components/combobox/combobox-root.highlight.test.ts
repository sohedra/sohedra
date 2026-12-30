import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const FRUIT = ["Apple", "Apricot", "Banana", "Blackberry"];

/** The combobox with focus on its input, and what `onItemHighlighted` told in `heard`. */
async function drawFocused({ root, ...props }: AppProps = {}) {
	const heard: string[] = [];
	const combobox = await drawCombobox({
		items: FRUIT,
		...props,
		root: {
			onItemHighlighted: (value, { reason, index }) =>
				void heard.push(`${value as string}:${index}:${reason}`),
			...root,
		},
	});
	await combobox.focus(props.inside ? "trigger" : "input");
	return { ...combobox, heard };
}

describe("Combobox.Root", () => {
	describe("the arrows", () => {
		it("open on the first or the last item, and go from item to item", async () => {
			const { press, highlighted, focused } = await drawFocused();
			await press("Down");
			expect(highlighted()).toEqual(["Apple"]);
			await press("Down");
			expect(highlighted()).toEqual(["Apricot"]);
			await press("Up");
			expect(highlighted()).toEqual(["Apple"]);
			await press("Escape");
			await press("Up");
			expect(highlighted()).toEqual(["Blackberry"]);
			expect(focused()).toBe("input");
		});

		it("pass through the input between the last item and the first", async () => {
			const { press, highlighted } = await drawFocused({ items: ["Apple", "Banana"] });
			await press("Up");
			await press("Down");
			expect(highlighted()).toEqual([]);
			await press("Down");
			expect(highlighted()).toEqual(["Apple"]);
			await press("Up");
			expect(highlighted()).toEqual([]);
			await press("Up");
			expect(highlighted()).toEqual(["Banana"]);
		});

		it("stop at both ends with `loopFocus={false}`", async () => {
			const { press, highlighted } = await drawFocused({
				items: ["Apple", "Banana"],
				root: { loopFocus: false },
			});
			await press("Down");
			await press("Up");
			expect(highlighted()).toEqual(["Apple"]);
			await press("Down");
			await press("Down");
			expect(highlighted()).toEqual(["Banana"]);
		});

		it("reach a disabled item, which Enter doesn't choose", async () => {
			const pressed: string[] = [];
			const { log, press, highlighted, names } = await drawFocused({
				itemProps: (name) => ({
					disabled: name === "Apricot",
					onPress: () => void pressed.push(name),
				}),
			});
			await press("Down");
			await press("Down");
			expect(highlighted()).toEqual(["Apricot"]);
			await press("Enter");
			expect(pressed).toEqual([]);
			expect(names()).not.toBeNull();
			expect(log).toEqual(["true:list-navigation"]);
		});

		it("start from the top again once something is typed", async () => {
			const { press, type, highlighted } = await drawFocused();
			await press("Down");
			await press("Down");
			await type("b");
			expect(highlighted()).toEqual([]);
			await press("Down");
			expect(highlighted()).toEqual(["Banana"]);
		});

		it("do nothing in a list without a match", async () => {
			const { log, press, type, linesOf, highlighted } = await drawFocused();
			await type("zz");
			await press("Down");
			await press("Up");
			await press("Enter");
			expect(highlighted()).toEqual([]);
			expect(linesOf("popup")).toBeNull();
			expect(log).toEqual(["true:input-change", "false:none"]);
		});
	});

	describe("with `autoHighlight`", () => {
		it("highlights the first match once something is typed, and Enter chooses it", async () => {
			const { log, press, type, highlighted } = await drawFocused({
				root: { autoHighlight: true },
			});
			await type("a");
			expect(highlighted()).toEqual(["Apple"]);
			await type("p");
			await type("r");
			expect(highlighted()).toEqual(["Apricot"]);
			await press("Enter");
			expect(log).toEqual(["true:input-change", '"Apricot":item-press', "false:item-press"]);
		});

		it("highlights nothing on a click alone, and goes around the list, not through the input", async () => {
			const { click, press, highlighted } = await drawFocused({ root: { autoHighlight: true } });
			await click("input");
			expect(highlighted()).toEqual([]);
			await press("Up");
			expect(highlighted()).toEqual(["Blackberry"]);
			await press("Down");
			expect(highlighted()).toEqual(["Apple"]);
		});

		it("highlights the first of the items that come after something was typed", async () => {
			const { props, act, type, highlighted } = await drawFocused({
				items: [],
				root: { autoHighlight: true, filter: null },
			});
			await type("a");
			expect(highlighted()).toEqual([]);
			props.items = ["Apple", "Banana"];
			await act();
			expect(highlighted()).toEqual(["Apple"]);
		});

		it("goes back to the chosen item once the text in the popup is emptied", async () => {
			const { press, type, highlighted } = await drawFocused({
				inside: true,
				value: "Banana",
				root: { autoHighlight: true },
			});
			await press("Enter");
			await type("a");
			expect(highlighted()).toEqual(["Apple"]);
			await press("Back");
			expect(highlighted()).toEqual(["Banana"]);
		});
	});

	describe("onItemHighlighted", () => {
		it("tells the value, the index among the matches and why, and of none", async () => {
			const { heard, press, hover, type } = await drawFocused();
			await press("Down");
			await press("Down");
			await hover("item Banana");
			await hover("page", 35);
			expect(heard).toEqual([
				"Apple:0:none",
				"Apricot:1:keyboard",
				"Banana:2:pointer",
				"undefined:-1:pointer",
			]);
			heard.length = 0;
			await type("b");
			await press("Down");
			await press("Down");
			await press("Escape");
			expect(heard).toEqual(["Banana:0:keyboard", "Blackberry:1:keyboard", "undefined:-1:none"]);
		});

		it("tells of the first match with `autoHighlight`, and of the next one in its place", async () => {
			const { heard, type } = await drawFocused({ root: { autoHighlight: true } });
			await type("a");
			await type("p");
			await type("r");
			expect(heard).toEqual(["Apple:0:none", "Apricot:0:none"]);
		});
	});
});
