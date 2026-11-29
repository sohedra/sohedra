// What only Svelte gives Checkbox.Root: a `bind:checked` a cancelled change leaves alone, and the
// hidden input through `bind:inputRef`. The bindings every checked control shares run in
// checkbox.conformance.test.ts.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import type { CheckboxRootChangeEventDetails } from "#lib/components/checkbox/checkbox-types.js";

import { hiddenInput } from "../../kit/kit-form.js";
import CheckboxDemo from "./fixtures/checkbox-demo.svelte";
import CheckboxRootBound from "./fixtures/checkbox-root-bound.svelte";

describe("Checkbox.Root", () => {
	it("leaves bind:checked alone when onCheckedChange cancels", async () => {
		const screen = await render(CheckboxRootBound, {
			initial: false,
			onCheckedChange: (_checked: boolean, details: CheckboxRootChangeEventDetails) =>
				details.cancel(),
		});

		await userEvent.click(screen.getByRole("checkbox"));

		await expect.element(screen.getByTestId("bound")).toHaveTextContent("false");
		expect(hiddenInput(screen.container).checked).toBe(false);
	});

	it("gives its hidden input through bind:inputRef", async () => {
		const screen = await render(CheckboxDemo);
		expect(screen.component.getInputRef()).toBe(hiddenInput(screen.container));
	});
});
