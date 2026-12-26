// Accordion.Panel on Lynx: its own size variables, and `keepMounted` from the root.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransition } from "../../kit/kit-animations.js";
import AccordionDemo from "./fixtures/accordion-demo.svelte";

describe("Accordion.Panel", () => {
	it("holds the size of its content while it opens", async () => {
		await render(AccordionDemo);
		await userEvent.tap(screen.getByTestId("one-trigger"));
		const panel = screen.getByTestId("one-panel");
		startTransition(panel);
		await fireEvent.layout(panel.children[0]!, { left: 0, top: 0, width: 200, height: 40 });
		expect(panel.style("--accordion-panel-height")).toBe("40px");
		expect(panel.style("--accordion-panel-width")).toBe("200px");
	});

	it("stays while closed when the root keeps the panels mounted", async () => {
		await render(AccordionDemo, { props: { keepMounted: true } });
		const [, panel] = screen.getByTestId("one").children;
		expect(panel!.attribute("data-testid")).toBe("one-panel");
		expect(panel!.style("display")).toBe("none");
	});
});
