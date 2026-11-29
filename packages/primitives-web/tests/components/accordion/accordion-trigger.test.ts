// Accordion.Trigger: its own `disabled` prop in its state.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import AccordionDemo from "./fixtures/accordion-demo.svelte";

describe("Accordion.Trigger", () => {
	it("renders data-disabled and passes disabled in its state when only it is disabled", async () => {
		let seen: boolean | undefined;
		const screen = await render(AccordionDemo, {
			items: [
				{
					label: "One",
					triggerProps: {
						disabled: true,
						class: (state) => {
							seen = state.disabled;
							return undefined;
						},
					},
				},
			],
		});
		const trigger = screen.getByRole("button", { name: "One" });
		await expect.element(trigger).toBeDisabled();
		await expect.element(trigger).toHaveAttribute("data-disabled");
		expect(seen).toBe(true);
	});
});
