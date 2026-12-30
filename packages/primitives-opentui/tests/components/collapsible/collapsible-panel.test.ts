import { describe, expect, it } from "vitest";

import { drawCollapsible } from "../../kit/kit-collapsible.js";

describe("Collapsible.Panel", () => {
	it("takes its room only while open, and is gone while closed", async () => {
		const { click, boxOf, find } = await drawCollapsible();
		const [, closed] = boxOf("after");
		expect(find("panel")).toBeUndefined();
		await click("trigger");
		expect(boxOf("panel")[3]).toBe(3);
		expect(boxOf("after")[1]).toBe(closed + 3);
		await click("trigger");
		expect(find("panel")).toBeUndefined();
		expect(boxOf("after")[1]).toBe(closed);
	});

	it("keeps what is typed in it with keepMounted, without room while closed", async () => {
		const { click, type, focus, press, focused, boxOf, isOpen, textIn } = await drawCollapsible({
			panel: { keepMounted: true },
		});
		const [, closed] = boxOf("after");
		await focus("trigger");
		await press("Tab");
		expect(focused()).toBe("after");
		await click("trigger");
		await click("note");
		await type("soon");
		await click("trigger");
		expect(isOpen()).toBe(false);
		expect(boxOf("after")[1]).toBe(closed);
		await click("trigger");
		expect(textIn("note")).toBe("soon");
	});

	it.each([true, false])(
		"leaves the focus nowhere as a button in it closes it, kept mounted: %s",
		async (keepMounted) => {
			const { focus, press, focused, isOpen, told } = await drawCollapsible({
				open: true,
				panel: { keepMounted },
			});
			await focus("done");
			await press("Enter");
			expect(isOpen()).toBe(false);
			expect(focused()).toBeNull();
			await press("Enter");
			expect(isOpen()).toBe(false);
			expect(told()).toEqual([]);
		},
	);

	it("leaves the focus where the app puts it as it closes", async () => {
		const { focus, focused, act, find, props } = await drawCollapsible({
			open: true,
			panel: { keepMounted: true },
		});
		await focus("note");
		await act(() => {
			props.open = false;
			find("after")!.focus();
		});
		expect(focused()).toBe("after");
	});

	it("is as wide as the terminal gives it, and wraps its text", async () => {
		const { act, setup, boxOf, linesOf } = await drawCollapsible({ open: true });
		await act(() => setup.resize(14, 20));
		expect(boxOf("panel")[3]).toBe(4);
		expect(linesOf("panel")!.slice(0, 2)).toEqual(["It ships on", "Monday"]);
	});
});
