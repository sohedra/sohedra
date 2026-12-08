// Select.Root's hidden input type: `hidden` while the select takes no part in a form (no Field,
// name, autoComplete, required or bound inputRef), so password managers skip it; else a text input.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import SelectDemo from "./fixtures/select-demo.svelte";
import SelectInField from "./fixtures/select-in-field.svelte";
import SelectInputRef from "./fixtures/select-input-ref.svelte";

/** The single hidden input, whatever its type: a `type="hidden"` input has no role. */
function hiddenInput(container: HTMLElement): HTMLInputElement {
	return container.querySelector('input[aria-hidden="true"]') as HTMLInputElement;
}

describe("Select.Root", () => {
	describe("the hidden input's type", () => {
		it("is hidden when the select takes no part in a form", async () => {
			const screen = await render(SelectDemo);

			expect(hiddenInput(screen.container)).toHaveAttribute("type", "hidden");
		});

		it.each([
			{ name: "name", rootProps: { name: "field" } },
			{ name: "autoComplete", rootProps: { autoComplete: "country" } },
			{ name: "required", rootProps: { required: true } },
		] as const)("is a text input when $name is set", async ({ rootProps }) => {
			const screen = await render(SelectDemo, { rootProps });

			expect(hiddenInput(screen.container)).not.toHaveAttribute("type");
		});

		it("is a text input inside Field.Root", async () => {
			const screen = await render(SelectInField);

			expect(hiddenInput(screen.container)).not.toHaveAttribute("type");
		});

		it("passes the focus a bound inputRef gives it to the trigger", async () => {
			const screen = await render(SelectInputRef);
			const trigger = page.getByTestId("trigger");
			await expect.element(trigger).not.toHaveFocus();

			// A form library focuses an invalid field through the ref; no user input reaches it.
			screen.component.focusInput();

			await expect.element(trigger).toHaveFocus();
		});
	});
});
