// The hidden input a list control submits through: `hidden` while the control takes no part in a
// form (no Field, name, autoComplete, required or bound inputRef), so password managers skip it,
// else a text input; and a bound inputRef's focus goes to the control's focus target.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, page } from "vitest/browser";

/** What the hidden-input suite renders for a member. */
export type HiddenInputSetup = {
	/** The control alone; `rootProps` go to its root. */
	// oxlint-disable-next-line typescript/no-explicit-any -- each member's fixture has its own props
	demo: Component<any>;
	/** The control inside a Field.Root. */
	// oxlint-disable-next-line typescript/no-explicit-any -- each member's fixture has its own props
	inField: Component<any>;
	/** The control with a bound inputRef; its `focusInput()` export focuses through the ref. */
	// oxlint-disable-next-line typescript/no-explicit-any -- each member's fixture has its own props
	inputRef: Component<any>;
	/** The element the inputRef's focus lands on. */
	focusTarget: () => Locator;
};

/** The single hidden input, whatever its type: a `type="hidden"` input has no role. */
function hiddenInput(container: HTMLElement): HTMLInputElement {
	return container.querySelector('input[aria-hidden="true"]') as HTMLInputElement;
}

/** Runs the hidden input's type cases for the control `name` ("Select.Root"). */
export function describeHiddenInputType(name: string, setup: () => HiddenInputSetup): void {
	// oxlint-disable-next-line vitest/valid-title -- it is a string, which the rule doesn't see
	describe(name, () => {
		describe("the hidden input's type", () => {
			it("is hidden when the control takes no part in a form", async () => {
				const screen = await render(setup().demo);

				expect(hiddenInput(screen.container)).toHaveAttribute("type", "hidden");
			});

			it.each([
				{ name: "name", rootProps: { name: "field" } },
				{ name: "autoComplete", rootProps: { autoComplete: "country" } },
				{ name: "required", rootProps: { required: true } },
			] as const)("is a text input when $name is set", async ({ rootProps }) => {
				const screen = await render(setup().demo, { rootProps });

				expect(hiddenInput(screen.container)).not.toHaveAttribute("type");
			});

			it("is a text input inside Field.Root", async () => {
				const screen = await render(setup().inField);

				expect(hiddenInput(screen.container)).not.toHaveAttribute("type");
			});

			it("passes the focus a bound inputRef gives it to the focus target", async () => {
				const screen = await render(setup().inputRef);
				const target = setup().focusTarget();
				await expect.element(target).not.toHaveFocus();

				// A form library focuses an invalid field through the ref; no user input reaches it.
				(screen.component as unknown as { focusInput(): void }).focusInput();

				await expect.element(target).toHaveFocus();
			});
		});
	});
}

/** The page's trigger, the focus target of a control whose input sits elsewhere. */
export const byTestId = (testId: string) => () => page.getByTestId(testId);
