// Accordion's value in the terminal: one item is open at a time, or several with `multiple`; an item can
// refuse to open, and knows its place among the others.
import { describe, expect, it } from "vitest";

import type { AccordionItemChangeEventDetails } from "../../../src/index.js";
import { drawnText } from "../../kit/kit-app.js";
import AccordionDemo from "./fixtures/accordion-demo.svelte";

const cancel = (_open: boolean, details: AccordionItemChangeEventDetails) => details.cancel();

describe("Accordion", () => {
	it("closes the open item as another opens", async () => {
		const { setup, frame } = await drawnText(AccordionDemo, {});
		expect(await frame()).toBe("0 one\n1 two\nnone");
		await setup.mockMouse.click(1, 0);
		expect(await frame()).toBe("0 one\nAbout one\n1 two\none");
		await setup.mockMouse.click(1, 2);
		expect(await frame()).toBe("0 one\n1 two\nAbout two\ntwo");
	});

	it("keeps several open with multiple", async () => {
		const { setup, frame } = await drawnText(AccordionDemo, { multiple: true, value: ["one"] });
		await frame();
		await setup.mockMouse.click(1, 2);
		expect(await frame()).toBe("0 one\nAbout one\n1 two\nAbout two\none+two");
	});

	it("moves between its triggers with Tab", async () => {
		const { setup, frame } = await drawnText(AccordionDemo, {});
		await frame();
		setup.renderer.root.findDescendantById("one-trigger")!.focus();
		setup.mockInput.pressTab();
		setup.mockInput.pressEnter();
		expect(await frame()).toContain("About two");
	});

	it.each([
		{ disabled: true },
		{ items: { one: { disabled: true } } },
		{ items: { one: { onOpenChange: cancel } } },
	])("stays closed with %o", async (props) => {
		const { setup, frame } = await drawnText(AccordionDemo, props);
		await setup.mockMouse.click(1, 0);
		expect(await frame()).toBe("0 one\n1 two\nnone");
	});
});
