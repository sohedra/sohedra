// Combobox.Label (field): should receive disabled prop from Field.Root; should receive name prop
// from Field.Root; Field.Label links to Combobox.Trigger when input is inside popup and trigger has
// an explicit id; does not apply validation ARIA attributes to input inside popup; Combobox.Label…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ComboboxFrame from "./fixtures/combobox-frame.svelte";

const ab = [
	{ value: "a", text: "a" },
	{ value: "b", text: "b" },
];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("Field", () => {
		it("should receive disabled prop from Field.Root", async () => {
			await render(ComboboxFrame, {
				field: { disabled: true },
				tree: { rendered: ab, withTrigger: true },
			});

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("disabled");

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("disabled");
		});

		it("should receive name prop from Field.Root", async () => {
			await render(ComboboxFrame, {
				field: { name: "field-combobox" },
				tree: { rendered: ab },
			});

			const hiddenInput = page.getByRole("textbox", { includeHidden: true }).element();
			expect(hiddenInput).toHaveAttribute("name", "field-combobox");
		});

		it("Field.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id", async () => {
			await render(ComboboxFrame, {
				field: {},
				fieldLabel: {},
				tree: {
					rendered: ab,
					inputInside: true,
					withTrigger: true,
					triggerProps: { id: "x-id" },
				},
			});

			const label = page.getByTestId("label").element() as HTMLLabelElement;
			const trigger = page.getByTestId("trigger").element();

			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("aria-labelledby", label.id);
			});
			expect(trigger).toHaveAttribute("id", "x-id");
		});

		it("does not apply validation ARIA attributes to input inside popup", async () => {
			await render(ComboboxFrame, {
				field: { invalid: true },
				description: true,
				fieldError: true,
				fieldErrorProps: { match: true },
				tree: { rendered: ab, inputInside: true, withTrigger: true },
			});

			const trigger = page.getByTestId("trigger").element();
			const description = page.getByTestId("description").element();
			const error = page.getByTestId("error").element();
			const triggerDescribedBy = trigger.getAttribute("aria-describedby");

			expect(trigger).toHaveAttribute("aria-invalid", "true");
			expect(triggerDescribedBy).toContain(description.id);
			expect(triggerDescribedBy).toContain(error.id);

			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());

			expect(input).not.toHaveAttribute("aria-invalid");
			expect(input).not.toHaveAttribute("aria-describedby");
			expect(input).not.toHaveAttribute("data-valid");
			expect(input).not.toHaveAttribute("data-invalid");
			expect(input).not.toHaveAttribute("data-touched");
			expect(input).not.toHaveAttribute("data-dirty");
			expect(input).not.toHaveAttribute("data-filled");
			expect(input).not.toHaveAttribute("data-focused");
		});

		it("Combobox.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id", async () => {
			await render(ComboboxFrame, {
				tree: {
					rendered: ab,
					withLabel: true,
					inputInside: true,
					withTrigger: true,
					triggerProps: { id: "x-id" },
				},
			});

			const label = page.getByTestId("label").element() as HTMLDivElement;
			const trigger = page.getByTestId("trigger").element();

			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("aria-labelledby", label.id);
			});
			expect(trigger).toHaveAttribute("id", "x-id");
		});

		it("Combobox.Label focuses trigger without opening when input is inside popup", async () => {
			await render(ComboboxFrame, {
				tree: { rendered: ab, withLabel: true, inputInside: true, withTrigger: true },
			});

			await userEvent.click(page.getByTestId("label").element());

			expect(page.getByTestId("trigger").element()).toHaveFocus();
			expect(page.getByRole("dialog").query()).toBe(null);
		});

		it("Field.Label", async () => {
			await render(ComboboxFrame, {
				field: {},
				spanLabel: true,
				tree: { rendered: [], withPortal: false },
			});

			expect(page.getByTestId("input").element()).toHaveAttribute(
				"aria-labelledby",
				page.getByTestId("label").element().id,
			);
		});

		it("Combobox.Label does not label Combobox.Input and warns when input is the form control", async () => {
			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

			await render(ComboboxFrame, {
				tree: { rendered: [], withLabel: true, withPortal: false },
			});

			await vi.waitFor(() => {
				expect(errorSpy.mock.calls.length).toBe(1);
			});

			expect(errorSpy.mock.calls[0]![0]).toContain(
				"Sohedra: <Combobox.Label> labels <Combobox.Trigger> only.",
			);
			expect(page.getByTestId("input").element()).not.toHaveAttribute("aria-labelledby");
			errorSpy.mockRestore();
		});

		it("does not set fallback aria-labelledby when no label is rendered", async () => {
			await render(ComboboxFrame, {
				tree: { rendered: [], withPortal: false, inputProps: { "aria-label": "Search" } },
			});

			// Label registration runs in effects the awaited render flushes, so any fallback would
			// already be set here.
			expect(page.getByTestId("input").element()).not.toHaveAttribute("aria-labelledby");
		});

		it("updates Combobox.Label linkage when root id changes", async () => {
			const view = await render(ComboboxFrame, {
				tree: {
					rendered: [],
					withLabel: true,
					withTrigger: true,
					inputInside: true,
					rootProps: { id: "first" },
				},
			});

			await view.rerender({
				tree: {
					rendered: [],
					withLabel: true,
					withTrigger: true,
					inputInside: true,
					rootProps: { id: "second" },
				},
			});

			const trigger = page.getByTestId("trigger").element();

			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("aria-labelledby", "second-label");
			});
			expect(trigger).toHaveAttribute("id", "second");
			expect(page.getByTestId("label").element()).toHaveAttribute("id", "second-label");
		});

		it("Field.Description", async () => {
			await render(ComboboxFrame, {
				field: {},
				description: true,
				tree: {
					rendered: [],
					withPortal: false,
					inputProps: { "aria-describedby": "external-description" },
				},
			});

			expect(page.getByTestId("input").element()).toHaveAttribute(
				"aria-describedby",
				`external-description ${page.getByTestId("description").element().id}`,
			);
		});
	});
});
