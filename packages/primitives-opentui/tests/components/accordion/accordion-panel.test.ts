// Accordion.Panel in the terminal: `keepMounted` from the root.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import AccordionDemo from "./fixtures/accordion-demo.svelte";

describe("Accordion.Panel", () => {
	it("stays, without room, while closed when the root keeps the panels mounted", async () => {
		const { setup, frame } = await drawnText(AccordionDemo, { keepMounted: true });
		expect(await frame()).toBe("0 one\n1 two\nnone");
		expect(setup.renderer.root.findDescendantById("one-panel")!.visible).toBe(false);
	});
});
