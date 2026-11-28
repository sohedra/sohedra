// Switch.Root from the keyboard: Enter and Space toggle it, as a span and as a native button.
import { describe, expect, it } from "vitest";

import SwitchRoot from "#lib/components/switch/switch-root.svelte";

import { createRenderer, screen } from "../../shim/index.js";
import SwitchRootInParent from "./fixtures/switch-root-in-parent.svelte";

describe("<Switch.Root />", () => {
	const { render } = createRenderer();

	describe("interactions", () => {
		it.each([{ key: "Enter" }, { key: "Space" }])(
			"can be activated with $key key",
			async ({ key }) => {
				const { user } = await render(SwitchRoot);

				const switchEl = screen.getByRole("switch");
				expect(switchEl).toHaveAttribute("aria-checked", "false");

				await user.keyboard("[Tab]");
				expect(switchEl).toHaveFocus();

				await user.keyboard(`[${key}]`);
				expect(switchEl).toHaveAttribute("aria-checked", "true");
			},
		);
	});

	it("can render a native button", async () => {
		const { container, user } = await render(SwitchRootInParent, {
			nativeButton: true,
			renderButton: true,
		});

		const switchEl = screen.getByRole("switch");
		expect(switchEl).toHaveAttribute("aria-checked", "false");
		expect(container.querySelector("button")).toBe(switchEl);

		await user.keyboard("[Tab]");
		expect(switchEl).toHaveFocus();

		await user.keyboard("[Enter]");
		expect(switchEl).toHaveAttribute("aria-checked", "true");

		await user.keyboard("[Space]");
		expect(switchEl).toHaveAttribute("aria-checked", "false");

		await user.click(switchEl);
		expect(switchEl).toHaveAttribute("aria-checked", "true");
	});
});
