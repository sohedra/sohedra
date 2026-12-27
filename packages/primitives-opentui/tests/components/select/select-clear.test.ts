import { describe, expect, it } from "vitest";

import { drawSearch } from "../../kit/kit-search.js";

describe("Select.Clear", () => {
	it("is there only while there is a text, and says why it emptied it", async () => {
		const { click, type, linesOf, textIn, label, focused, queries } = await drawSearch({
			value: "de",
		});
		await click("trigger");
		expect(linesOf("clear")).toBeNull();
		await type("j");
		expect(linesOf("clear")).toEqual(["x"]);
		await click("clear");
		expect(linesOf("clear")).toBeNull();
		expect(textIn("input")).toBe("");
		expect(label()).toBe("Germany");
		expect(focused()).toBe("input");
		expect(queries().at(-1)).toBe('"":clear-press');
	});

	it("does nothing while it is disabled, and says so", async () => {
		const { click, type, linesOf, textIn, queries } = await drawSearch({
			clear: { disabled: true },
		});
		await click("trigger");
		await type("j");
		expect(linesOf("clear")).toEqual(["-"]);
		await click("clear");
		expect(textIn("input")).toBe("j");
		expect(queries()).toEqual(['"j":input-change']);
	});

	it("runs no press handler while the select is disabled", async () => {
		const pressed: string[] = [];
		const { click, linesOf } = await drawSearch({
			open: true,
			root: { disabled: true },
			provider: { defaultValue: "ja" },
			clear: { onPress: () => void pressed.push("clear") },
		});
		expect(linesOf("clear")).toEqual(["-"]);
		await click("clear");
		expect(pressed).toEqual([]);
	});

	it.each(["a", " "])('drops the highlight along with the text "%s"', async (text) => {
		const { click, press, highlighted, found } = await drawSearch({
			provider: { defaultValue: text },
		});
		await click("trigger");
		await press("Down");
		expect(highlighted()).toEqual(["Australia"]);
		await click("clear");
		expect(found()).toHaveLength(4);
		expect(highlighted()).toEqual([]);
	});

	it("gives focus back to the field from a box of the app that the press gave it to", async () => {
		const { click, type, focused } = await drawSearch({ search: { focusable: true } });
		await click("trigger");
		await type("j");
		await click("clear");
		expect(focused()).toBe("input");
	});

	it("is passed over by Tab", async () => {
		const { click, type, press, focus, linesOf, focused } = await drawSearch({ nested: true });
		await click("trigger");
		await type("j");
		expect(linesOf("clear")).toEqual(["x"]);
		await press("Tab");
		expect(focused()).toBe("region");
		await focus("input");
		expect(focused()).toBe("input");
	});

	it("runs the app's own press handler", async () => {
		const pressed: string[] = [];
		const { click, type, textIn } = await drawSearch({
			clear: { onPress: () => void pressed.push("clear") },
		});
		await click("trigger");
		await type("j");
		await click("clear");
		expect(pressed).toEqual(["clear"]);
		expect(textIn("input")).toBe("");
	});
});
