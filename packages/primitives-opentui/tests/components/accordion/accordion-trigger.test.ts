import { describe, expect, it } from "vitest";

import { drawAccordion } from "../../kit/kit-accordion.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import AccordionWrapped from "./fixtures/accordion-wrapped.svelte";

describe("Accordion.Trigger", () => {
	it.each(["Enter", "Space"] as const)("opens and closes its item with %s", async (key) => {
		const { focus, press, open, focused, told } = await drawAccordion();
		await focus("trigger Returns");
		await press(key);
		expect(open()).toEqual(["Returns"]);
		await press(key);
		expect(open()).toEqual([]);
		expect(focused()).toBe("trigger Returns");
		expect(told()).toEqual(["Returns:trigger-press", "none:trigger-press"]);
	});

	it("is a stop for Tab, with what is in the open panels between", async () => {
		const { focus, press, focused } = await drawAccordion({
			root: { defaultValue: ["Shipping"], keepMounted: true },
			items: [{ name: "Shipping" }, { name: "Returns" }],
		});
		await focus("trigger Shipping");
		const visited = [];
		for (let i = 0; i < 5; i++) {
			await press("Tab");
			visited.push(focused());
		}
		expect(visited).toEqual([
			"edit Shipping",
			"note Shipping",
			"trigger Returns",
			"edit Returns",
			"after",
		]);
		await press("Tab", { shift: true });
		expect(focused()).toBe("edit Returns");
	});

	it("does nothing while it alone is disabled, and says so", async () => {
		const { click, focus, press, focused, told } = await drawAccordion({
			items: [{ name: "Shipping" }, { name: "Returns", trigger: { disabled: true } }],
		});
		await click("trigger Returns");
		await focus("edit Shipping");
		await press("Tab");
		expect(focused()).toBe("edit Returns");
		expect(told()).toEqual([]);
	});

	it("doesn't hear the press or the keys of a control beside it or in its panel", async () => {
		const { click, type, focus, press, open, textIn, told } = await drawAccordion({
			root: { defaultValue: ["Shipping"] },
		});
		await click("edit Shipping");
		await focus("edit Returns");
		await press("Space");
		await click("note Shipping");
		await type("a b");
		await press("Enter");
		expect(textIn("note Shipping")).toBe("a b");
		expect(open()).toEqual(["Shipping"]);
		expect(told()).toEqual(["edit Shipping", "edit Returns"]);
	});

	it("opens its item as a button of the app's own, with the app's own handler first", async () => {
		const { click, focus, press, linesOf, log } = await drawScreen(AccordionWrapped, {});
		await click("faq");
		expect(linesOf("answer")).toEqual(["Two days"]);
		await focus("faq");
		await press("Space");
		expect(linesOf("answer")).toBeNull();
		expect(log).toEqual(["pressed", "opened", "pressed", "closed"]);
	});
});
