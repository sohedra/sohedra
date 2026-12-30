import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const LINES = Array.from({ length: 30 }, (_, index) => `Line ${index}`);

/** The combobox of thirty lines, five in sight, opened by a click. */
async function drawLong(props: AppProps = {}) {
	const combobox = await drawCombobox({ items: LINES, list: { maxHeight: 5 }, ...props });
	await combobox.click("trigger", 0);
	return combobox;
}

describe("Combobox.List", () => {
	it.each([{ inside: false }, { inside: true }])(
		"opens at its chosen item each time, inside=$inside",
		async ({ inside }) => {
			const { press, names, highlighted } = await drawLong({ inside, value: "Line 20" });
			expect(highlighted()).toEqual(["Line 20"]);
			await press("Escape");
			await press("Down");
			expect(names()).toContain("Line 20");
			expect(highlighted()).toEqual(["Line 20"]);
		},
	);

	it("opens at its chosen item each time with items the app renders one by one", async () => {
		const { press, names, highlighted } = await drawLong({
			inside: true,
			rendered: LINES,
			value: "Line 20",
		});
		await press("Escape");
		await press("Enter");
		expect(names()).toContain("Line 20");
		expect(highlighted()).toEqual(["Line 20"]);
	});

	it("opens at its chosen item without a height of its own", async () => {
		const { highlighted } = await drawLong({ list: {}, value: "Line 29" });
		expect(highlighted()).toEqual(["Line 29"]);
	});

	it("scrolls only as far as the highlighted item needs, both ways", async () => {
		const { press, names, highlighted } = await drawLong();
		for (let i = 0; i < 6; i++) {
			await press("Down");
		}
		expect(names()).toEqual(LINES.slice(1, 6));
		await press("Up");
		expect(names()).toEqual(LINES.slice(1, 6));
		for (let i = 0; i < 4; i++) {
			await press("Up");
		}
		expect(highlighted()).toEqual(["Line 0"]);
		expect(names()?.[0]).toBe("Line 0");
	});

	it("starts at the top again as something is typed, with `autoHighlight` on the first", async () => {
		for (const autoHighlight of [false, true]) {
			const { press, type, names, highlighted } = await drawLong({ root: { autoHighlight } });
			await press("Up");
			expect(names()).toEqual(LINES.slice(25));
			await type("i");
			expect(names()?.[0]).toBe("Line 0");
			expect(highlighted()).toEqual(autoHighlight ? ["Line 0"] : []);
		}
	});

	it("scrolls under the wheel, and a click chooses what that brought", async () => {
		const { app, act, mouse, boxOf, names, click } = await drawLong();
		const [x, y] = boxOf("list");
		for (let i = 0; i < 6; i++) {
			await act(() => mouse.scroll(x + 2, y + 1, "down"));
		}
		const shown = names()!;
		expect(shown).not.toContain("Line 0");
		await click(`item ${shown[1]}`);
		expect(app.held().value).toBe(shown[1]);
	});

	it("is as high as its items when there is room for them", async () => {
		const { click, boxOf, type } = await drawCombobox();
		await click("input");
		expect(boxOf("list")[3]).toBe(3);
		await type("a");
		await type("p");
		expect(boxOf("list")[3]).toBe(1);
	});
});

describe("Combobox.Status", () => {
	it("keeps its row in a popup without room for it and the list", async () => {
		const { click, linesOf } = await drawLong({ status: true, popup: { height: 4 } });
		await click("input");
		expect(linesOf("status")).toEqual(["Loading"]);
	});
});

describe("Combobox.Empty", () => {
	it("keeps its row in a popup without room for it and the list", async () => {
		const { focus, type, linesOf } = await drawCombobox({
			popup: { height: 4 },
			list: { border: true },
		});
		await focus("input");
		await type("zz");
		expect(linesOf("empty")).toEqual(["Nothing"]);
	});

	it("shows only while nothing matches", async () => {
		const { focus, type, press, listed } = await drawCombobox();
		await focus("input");
		await type("b");
		expect(listed()).toEqual(["Banana"]);
		await type("x");
		expect(listed()).toEqual(["Nothing"]);
		await press("Back");
		expect(listed()).toEqual(["Banana"]);
	});
});
