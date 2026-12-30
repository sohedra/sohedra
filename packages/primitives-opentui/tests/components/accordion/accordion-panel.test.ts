import { describe, expect, it } from "vitest";

import { drawAccordion } from "../../kit/kit-accordion.js";

describe("Accordion.Panel", () => {
	it("is gone while closed, with what was typed in it", async () => {
		const { click, type, find, textIn } = await drawAccordion();
		expect(find("panel Shipping")).toBeUndefined();
		await click("trigger Shipping");
		await click("note Shipping");
		await type("soon");
		await click("trigger Shipping");
		expect(find("panel Shipping")).toBeUndefined();
		await click("trigger Shipping");
		expect(textIn("note Shipping")).toBe("");
	});

	it("keeps what was typed in it when the root keeps the panels mounted, without room", async () => {
		const { click, type, linesOf, textIn, screen } = await drawAccordion({
			root: { keepMounted: true },
		});
		expect(screen()[1]).toContain("Returns");
		await click("trigger Shipping");
		await click("note Shipping");
		await type("soon");
		await click("trigger Shipping");
		expect(linesOf("panel Shipping")).toBeNull();
		expect(screen()[1]).toContain("Returns");
		await click("trigger Shipping");
		expect(textIn("note Shipping")).toBe("soon");
	});

	it("has its own say over the root's keepMounted", async () => {
		const { find } = await drawAccordion({
			root: { keepMounted: true },
			items: [{ name: "Shipping", panel: { keepMounted: false } }, { name: "Returns" }],
		});
		expect(find("panel Shipping")).toBeUndefined();
		expect(find("panel Returns")).toBeDefined();
	});

	it("keeps neither the focus nor the keys as the app closes it around them", async () => {
		const { focus, type, focused, textIn, props, act, press } = await drawAccordion({
			value: ["Shipping"],
			root: { keepMounted: true },
		});
		await focus("note Shipping");
		await type("a");
		props.value = [];
		await act();
		expect(focused()).toBeNull();
		await type("b");
		expect(textIn("note Shipping")).toBe("a");
		await press("Tab");
		expect(focused()).toBe("trigger Shipping");
	});

	it("moves what is below as its content grows", async () => {
		const { click, props, act, boxOf } = await drawAccordion();
		await click("trigger Shipping");
		const before = boxOf("trigger Returns")[1];
		props.items = [{ name: "Shipping", panel: { height: 5 } }, { name: "Returns" }];
		await act();
		expect(boxOf("panel Shipping")[3]).toBe(5);
		expect(boxOf("trigger Returns")[1]).toBe(before + 3);
	});
});
