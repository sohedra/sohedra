// Collapsible.Trigger: its own `disabled` prop in its state.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

describe("Collapsible.Trigger", () => {
	it("renders data-disabled and passes disabled in its state when only it is disabled", async () => {
		let seen: boolean | undefined;
		const screen = await render(CollapsibleDemo, {
			triggerProps: {
				disabled: true,
				class: (state) => {
					seen = state.disabled;
					return undefined;
				},
			},
		});
		const trigger = screen.getByRole("button", { name: "Toggle" });
		await expect.element(trigger).toBeDisabled();
		await expect.element(trigger).toHaveAttribute("data-disabled");
		expect(seen).toBe(true);
	});

	it("follows the root's disabled when it sets none", async () => {
		const screen = await render(CollapsibleDemo, { rootProps: { disabled: true } });
		await expect
			.element(screen.getByRole("button", { name: "Toggle" }))
			.toHaveAttribute("data-disabled");
	});
});
