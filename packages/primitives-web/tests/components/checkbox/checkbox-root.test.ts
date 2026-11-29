// Checkbox.Root behaviour that only a checkbox has: its keys, its attributes and the indicator's,
// a cancelled change, the mixed state, how a label names it and how a wrapping label presses it,
// and its native button. What every checked control shares runs in checkbox.conformance.test.ts.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { CheckboxRootChangeEventDetails } from "#lib/components/checkbox/checkbox-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { hiddenInput } from "../../kit/kit-form.js";
import CheckboxAriaLabels from "./fixtures/checkbox-aria-labels.svelte";
import CheckboxDemo from "./fixtures/checkbox-demo.svelte";
import CheckboxDynamicLabel from "./fixtures/checkbox-dynamic-label.svelte";
import CheckboxRootBound from "./fixtures/checkbox-root-bound.svelte";
import CheckboxRootInLabel from "./fixtures/checkbox-root-in-label.svelte";
import CheckboxRootInParent from "./fixtures/checkbox-root-in-parent.svelte";
import CheckboxRootWithLabels from "./fixtures/checkbox-root-with-labels.svelte";

// An empty checkbox has no size, and userEvent only clicks visible elements.
const SIZED = "display: inline-block; width: 16px; height: 16px";

describe("Checkbox.Root", () => {
	it("sets aria-checked, and aria-required once required", async () => {
		const screen = await render(CheckboxDemo, { "data-testid": "test", required: false });

		expect(screen.getByRole("checkbox").element()).toBe(screen.getByTestId("test").element());
		await expect.element(screen.getByRole("checkbox")).toHaveAttribute("aria-checked");
		await screen.rerender({ required: true });
		await expect.element(screen.getByRole("checkbox")).toHaveAttribute("aria-required", "true");
	});

	it("lets the user's attributes override its own", async () => {
		const screen = await render(CheckboxDemo, { role: "switch" });
		expect(screen.container.firstElementChild as HTMLElement).toHaveAttribute("role", "switch");
	});

	it("renders no text beside the checkbox", async () => {
		const screen = await render(CheckboxDemo, { name: "terms", uncheckedValue: "off" });
		expect(screen.container.textContent).toBe("");
	});

	it("toggles on each press, and its hidden input with it", async () => {
		const screen = await render(CheckboxDemo);
		const checkbox = screen.getByRole("checkbox");
		const input = hiddenInput(screen.container);

		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		expect(input.checked).toBe(false);

		await userEvent.click(checkbox);

		await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
		expect(input.checked).toBe(true);

		await userEvent.click(checkbox);

		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		expect(input.checked).toBe(false);
	});

	it("stays as it is when onCheckedChange cancels a press", async () => {
		const handleChange = vi.fn((_: boolean, eventDetails: CheckboxRootChangeEventDetails) => {
			eventDetails.cancel();
		});
		const screen = await render(CheckboxDemo, { onCheckedChange: handleChange });
		const checkbox = screen.getByRole("checkbox");

		await userEvent.click(checkbox);

		expect(handleChange.mock.calls.length).toBe(1);
		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		expect(hiddenInput(screen.container).checked).toBe(false);
	});

	it("toggles with the Space key", async () => {
		const screen = await render(CheckboxDemo);
		const checkbox = screen.getByRole("checkbox");
		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");

		await userEvent.tab();
		await expect.element(checkbox).toHaveFocus();

		await userEvent.keyboard(" ");
		await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
	});

	it("does not toggle with the Enter key", async () => {
		const screen = await render(CheckboxDemo);
		const checkbox = screen.getByRole("checkbox");
		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");

		await userEvent.tab();
		await expect.element(checkbox).toHaveFocus();

		await userEvent.keyboard("{Enter}");
		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
	});

	// The case is the event object a handler holds after the checkbox handled Enter.
	it("leaves the keydown event's own preventDefault and defaultPrevented after Enter", async () => {
		let keydown: KeyboardEvent | undefined;
		const screen = await render(CheckboxDemo, {
			onkeydown: (event: KeyboardEvent) => {
				keydown = event;
			},
		});

		dispatch(screen.getByRole("checkbox"), "keydown", { key: "Enter" });
		await Promise.resolve();

		expect(Object.hasOwn(keydown!, "preventDefault")).toBe(false);
		expect(Object.hasOwn(keydown!, "defaultPrevented")).toBe(false);
		// The native default (a button's activation) stays canceled.
		expect(keydown!.defaultPrevented).toBe(true);
	});

	it("puts its state attributes on the root and the indicator", async () => {
		const screen = await render(CheckboxDemo, {
			indicator: {},
			defaultChecked: true,
			disabled: true,
			readOnly: true,
			required: true,
		});
		const checkbox = screen.getByRole("checkbox");
		const indicator = screen.getByTestId("indicator");

		await expect.element(checkbox).toHaveAttribute("data-checked", "");
		await expect.element(checkbox).not.toHaveAttribute("data-unchecked");

		await expect.element(checkbox).toHaveAttribute("data-disabled", "");
		await expect.element(checkbox).toHaveAttribute("data-readonly", "");
		await expect.element(checkbox).toHaveAttribute("data-required", "");

		await expect.element(indicator).toHaveAttribute("data-checked", "");
		await expect.element(indicator).not.toHaveAttribute("data-unchecked");

		await expect.element(indicator).toHaveAttribute("data-disabled", "");
		await expect.element(indicator).toHaveAttribute("data-readonly", "");
		await expect.element(indicator).toHaveAttribute("data-required", "");

		await screen.rerender({ disabled: false, readOnly: false });
		await userEvent.click(checkbox);

		await expect.element(checkbox).toHaveAttribute("data-unchecked", "");
		await expect.element(checkbox).not.toHaveAttribute("data-checked");
	});

	describe("indeterminate", () => {
		it('sets aria-checked to "mixed"', async () => {
			const screen = await render(CheckboxDemo, { indeterminate: true });
			await expect.element(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "mixed");
		});

		it("stays mixed when pressed", async () => {
			const screen = await render(CheckboxDemo, { indeterminate: true });
			const checkbox = screen.getByRole("checkbox");
			await expect.element(checkbox).toHaveAttribute("aria-checked", "mixed");

			await userEvent.click(checkbox);

			await expect.element(checkbox).toHaveAttribute("aria-checked", "mixed");
		});

		it("is not mixed when indeterminate is not set", async () => {
			const screen = await render(CheckboxDemo);
			await expect
				.element(screen.getByRole("checkbox"))
				.not.toHaveAttribute("aria-checked", "mixed");
		});

		it("stays mixed when checked is set too", async () => {
			const screen = await render(CheckboxDemo, { indeterminate: true, checked: true });
			await expect.element(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "mixed");
		});

		it("sets the hidden input's indeterminate property", async () => {
			const screen = await render(CheckboxDemo, { indeterminate: true });

			expect(hiddenInput(screen.container).indeterminate).toBe(true);
		});

		it("keeps the hidden input indeterminate when a press changes checked", async () => {
			const screen = await render(CheckboxRootBound, {
				"data-testid": "button",
				indeterminate: true,
			});

			// A native click on the hidden input clears `indeterminate` before toggling.
			await userEvent.click(screen.getByTestId("button"));

			const input = hiddenInput(screen.container);
			await expect.poll(() => input.checked).toBe(true);
			expect(input.indeterminate).toBe(true);
		});

		it("puts data-indeterminate on the root and the indicator", async () => {
			const screen = await render(CheckboxDemo, { indeterminate: true, indicator: {} });

			await expect.element(screen.getByRole("checkbox")).toHaveAttribute("data-indeterminate", "");
			await expect
				.element(screen.getByTestId("indicator"))
				.toHaveAttribute("data-indeterminate", "");
		});
	});

	it("renders as a native button that Space and a press toggle, and Enter doesn't", async () => {
		const screen = await render(CheckboxRootInParent, { nativeButton: true, renderButton: true });
		const checkbox = screen.getByRole("checkbox");
		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		expect(screen.container.querySelector("button")).toBe(checkbox.element());

		await userEvent.tab();
		await expect.element(checkbox).toHaveFocus();

		await userEvent.keyboard("{Enter}");
		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");

		await userEvent.keyboard(" ");
		await expect.element(checkbox).toHaveAttribute("aria-checked", "true");

		await userEvent.click(checkbox);
		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
	});

	// The checked-control suite asserts these with Switch's names and ids.
	it("puts the name on the hidden input, not the root", async () => {
		const screen = await render(CheckboxDemo, { name: "checkbox-name" });

		await expect
			.element(page.elementLocator(hiddenInput(screen.container)))
			.toHaveAttribute("name", "checkbox-name");
		await expect.element(screen.getByRole("checkbox")).not.toHaveAttribute("name");
	});

	it("puts its id on the native button, and none on the hidden input", async () => {
		const screen = await render(CheckboxRootWithLabels, {
			labels: [{ for: "myCheckbox", text: "Toggle" }],
			id: "myCheckbox",
			nativeButton: true,
			renderButton: true,
			style: SIZED,
		});
		const checkbox = screen.getByRole("checkbox");
		await expect.element(checkbox).toHaveAttribute("id", "myCheckbox");

		const hidden = hiddenInput(screen.container);
		expect(hidden).not.toBe(undefined);
		expect(hidden).not.toHaveAttribute("id", "myCheckbox");

		await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		await userEvent.click(screen.getByText("Toggle"));
		await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
	});

	describe("with native labels", () => {
		it("toggles once per press on the checkbox itself inside a wrapping label", async () => {
			const screen = await render(CheckboxRootInLabel, { style: SIZED });
			const checkbox = screen.getByRole("checkbox");

			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");

			await userEvent.click(checkbox);

			await expect.element(checkbox).toHaveAttribute("aria-checked", "true");

			await userEvent.click(checkbox);

			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("is named by aria-label over an associated label", async () => {
			const screen = await render(CheckboxAriaLabels, {
				nativeLabel: "lease.pdf",
				nativeAriaLabel: "lease.pdf",
				fieldLabel: "notes.txt",
				fieldAriaLabel: "notes.txt",
			});

			const nativeLabelled = screen.getByRole("checkbox").nth(0);
			const fieldLabelled = screen.getByRole("checkbox").nth(1);
			await expect.element(nativeLabelled).not.toHaveAttribute("aria-labelledby");
			await expect.element(nativeLabelled).toHaveAccessibleName("lease.pdf");
			await expect.element(fieldLabelled).not.toHaveAttribute("aria-labelledby");
			await expect.element(fieldLabelled).toHaveAccessibleName("notes.txt");
		});

		it.each(["", " ", "\n\t "])("ignores a blank aria-label (%j)", async (ariaLabel) => {
			const screen = await render(CheckboxAriaLabels, {
				nativeAriaLabel: ariaLabel,
				fieldAriaLabel: ariaLabel,
				sibling: true,
			});

			const checkboxes = screen.getByRole("checkbox");
			await expect.element(checkboxes.nth(0)).toHaveAccessibleName("Native label");
			await expect.element(checkboxes.nth(1)).toHaveAccessibleName("Field label");
			await expect.element(checkboxes.nth(2)).toHaveAccessibleName("Sibling label");
		});
	});

	describe.each(["native", "Field.Label"] as const)("with a %s label that changes", (labelType) => {
		it("is named by aria-label while it is set and not blank, else by the label", async () => {
			const screen = await render(CheckboxDynamicLabel, { labelType });
			const checkbox = screen.getByRole("checkbox");

			await expect.element(checkbox).toHaveAccessibleName("Associated label");

			await screen.rerender({ ariaLabel: "Custom name" });
			await expect.element(checkbox).toHaveAccessibleName("Custom name");

			await screen.rerender({ ariaLabel: " \n\t " });
			await expect.element(checkbox).toHaveAccessibleName("Associated label");

			await screen.rerender({ ariaLabel: "Custom name" });
			await expect.element(checkbox).toHaveAccessibleName("Custom name");

			await screen.rerender({ ariaLabel: undefined });
			await expect.element(checkbox).toHaveAccessibleName("Associated label");
		});

		it("is named by the label while it is mounted, unless aria-label is set", async () => {
			const screen = await render(CheckboxDynamicLabel, { labelType, showLabel: false });
			const checkbox = screen.getByRole("checkbox");

			await expect.element(checkbox).toHaveAccessibleName("");

			await screen.rerender({ showLabel: true });
			await expect.element(checkbox).toHaveAccessibleName("Associated label");

			await screen.rerender({ showLabel: false });
			await expect.element(checkbox).toHaveAccessibleName("");
			await expect.element(checkbox).not.toHaveAttribute("aria-labelledby");

			await screen.rerender({ ariaLabel: "Custom name" });
			await expect.element(checkbox).toHaveAccessibleName("Custom name");

			await screen.rerender({ showLabel: true, ariaLabel: "Custom name" });
			await expect.element(checkbox).toHaveAccessibleName("Custom name");

			await screen.rerender({ showLabel: false, ariaLabel: "Custom name" });
			await expect.element(checkbox).toHaveAccessibleName("Custom name");

			await screen.rerender({ showLabel: true, ariaLabel: undefined });
			await expect.element(checkbox).toHaveAccessibleName("Associated label");
		});
	});
});
