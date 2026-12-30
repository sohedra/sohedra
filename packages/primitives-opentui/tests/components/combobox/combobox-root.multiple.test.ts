import { describe, expect, it } from "vitest";

import type { ComboboxRootChangeEventDetails } from "../../../src/index.js";
import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const PLACES = [{ inside: false }, { inside: true }];

/** The combobox of several values, its popup opened by a key. */
async function drawOpen({ root, ...props }: AppProps = {}) {
	const combobox = await drawCombobox({ ...props, root: { multiple: true, ...root } });
	await combobox.focus(props.inside ? "trigger" : "input");
	await combobox.press("Down");
	combobox.log.length = 0;
	return combobox;
}

describe("Combobox.Root", () => {
	describe("with `multiple`", () => {
		it("adds each item pressed, takes it out when it is pressed again, and stays open", async () => {
			const { log, click, press, chosen, names } = await drawOpen();
			await press("Enter");
			await click("item Cherry");
			await click("item Apple");
			expect(names()).not.toBeNull();
			expect(chosen()).toEqual(["Cherry"]);
			expect(log).toEqual([
				'["Apple"]:item-press',
				'["Apple","Cherry"]:item-press',
				'["Cherry"]:item-press',
			]);
		});

		it("starts empty with null, and a choice makes a list of one", async () => {
			const { app, press, text } = await drawOpen({ value: null });
			expect(text()).toBe("");
			await press("Enter");
			expect(app.held().value).toEqual(["Apple"]);
		});

		it("never shows its values in the input", async () => {
			const { text, props, act } = await drawOpen({ value: ["Apple"] });
			expect(text()).toBe("");
			props.value = ["Apple", "Cherry"];
			await act();
			expect(text()).toBe("");
		});

		it("follows the list the app sets while it is open", async () => {
			const { props, act, chosen, log } = await drawOpen({ value: ["Apple"] });
			props.value = ["Banana", "Cherry"];
			await act();
			expect(chosen()).toEqual(["Banana", "Cherry"]);
			expect(log).toEqual([]);
		});

		it("opens on the first chosen item of the list", async () => {
			const { highlighted } = await drawOpen({ value: ["Cherry", "Banana"] });
			expect(highlighted()).toEqual(["Banana"]);
		});

		it("takes out an object that isItemEqualToValue finds", async () => {
			const items = [
				{ id: 1, label: "Ada" },
				{ id: 2, label: "Bo" },
			];
			const { app, press, chosen } = await drawOpen({
				items,
				value: [{ id: 1, label: "Ada" }],
				root: {
					isItemEqualToValue: (item: { id: number }, value: { id: number }) => item.id === value.id,
				},
			});
			expect(chosen()).toEqual(["Ada"]);
			await press("Enter");
			expect(app.held().value).toEqual([]);
		});
	});

	describe("with `multiple`, once something is typed", () => {
		it("closes with a choice, and empties the input beside the popup", async () => {
			const { log, type, press, text, names } = await drawOpen({
				root: {
					onInputValueChange: (next, { reason, isItemPress }) =>
						void log.push(`"${next}":${reason}:${isItemPress ?? false}`),
				},
			});
			await type("b");
			await press("Down");
			await press("Enter");
			expect(names()).toBeNull();
			expect(text()).toBe("");
			expect(log).toEqual([
				'"b":input-change:false',
				'["Banana"]:item-press',
				"false:item-press",
				'"":input-clear:true',
			]);
		});

		it("empties the input in the popup, which stays open on the item just chosen", async () => {
			const { log, type, press, text, names, chosen, highlighted, focused } = await drawOpen({
				inside: true,
			});
			await type("b");
			await press("Down");
			await press("Enter");
			expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
			expect(text()).toBe("");
			expect(chosen()).toEqual(["Banana"]);
			expect(highlighted()).toEqual(["Banana"]);
			expect(focused()).toBe("input");
			expect(log).toEqual(['["Banana"]:item-press']);
		});

		it("goes back to the first chosen item as the one found is taken out", async () => {
			const { type, press, chosen, highlighted } = await drawOpen({
				inside: true,
				value: ["Apple", "Banana"],
			});
			await type("b");
			await press("Down");
			await press("Enter");
			expect(chosen()).toEqual(["Apple"]);
			expect(highlighted()).toEqual(["Apple"]);
		});

		it.each(PLACES)(
			"lists all items again on the next opening after a close without a choice, inside=$inside",
			async ({ inside }) => {
				const { type, press, names, text } = await drawOpen({ inside });
				await type("b");
				await press("Escape");
				expect(names()).toBeNull();
				await press("Down");
				expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
				expect(text()).toBe("");
			},
		);

		it("keeps the text when the app cancels its emptying, until the popup closes", async () => {
			let isKept = true;
			const { type, press, text, names } = await drawOpen({
				inside: true,
				root: {
					onInputValueChange: (_, details: ComboboxRootChangeEventDetails) => {
						if (details.reason === "input-clear" && isKept) {
							details.cancel();
						}
					},
				},
			});
			await type("b");
			await press("Down");
			await press("Enter");
			expect(text()).toBe("b");
			expect(names()).toEqual(["Banana"]);
			isKept = false;
			await press("Escape");
			await press("Down");
			expect(text()).toBe("");
		});
	});
});
