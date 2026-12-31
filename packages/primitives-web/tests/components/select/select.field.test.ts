// Select in a Field, beyond the field-control suite: when its value counts as filled, focus moving
// into its popup, validation by keyboard and on submit, the Field's label, id, name and disabled
// state reaching its parts, and a Form's errors and submission.

import { userEvent as testingUserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { hiddenInput } from "../../kit/kit-form.js";
import SelectInField from "./fixtures/select-in-field.svelte";
import SelectInFieldset from "./fixtures/select-in-fieldset.svelte";
import SelectInForm from "./fixtures/select-in-form.svelte";

const SELECT_OPTION = [
	{ value: "", label: "Select" },
	{ value: "1", label: "Option 1" },
];
const FONTS = [
	{ value: "sans", label: "Sans-serif" },
	{ value: "serif", label: "Serif" },
];
const AB = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
];

const trigger = () => page.getByRole("combobox");

/** Testing Library's simulated input, for the label clicks (see each case). */
const simulatedUser = testingUserEvent.setup();

/** Moves focus to the trigger from a script: a click would open the select. */
async function focusTrigger() {
	(trigger().element() as HTMLElement).focus();
	await expect.element(trigger()).toHaveFocus();
}

describe("Select.Trigger", () => {
	describe("in a Field", () => {
		it("shows data-filled once an item is chosen, and the popup doesn't", async () => {
			await render(SelectInField, { items: SELECT_OPTION });
			await expect.element(trigger()).not.toHaveAttribute("data-filled");

			await userEvent.click(trigger());
			await userEvent.click(page.getByRole("option", { name: "Option 1" }));
			await expect.element(trigger()).toHaveAttribute("data-filled", "");

			await userEvent.click(trigger());
			await expect.element(page.getByRole("listbox")).not.toHaveAttribute("data-filled");
		});

		it("shows data-filled for a default value", async () => {
			await render(SelectInField, {
				control: { defaultValue: "1" },
				items: [SELECT_OPTION[1]!],
			});

			await expect.element(trigger()).toHaveAttribute("data-filled");
		});

		it("shows no data-filled for a value that serializes to an empty string", async () => {
			await render(SelectInField, { value: "", items: SELECT_OPTION });

			await expect.element(trigger()).not.toHaveAttribute("data-filled");
		});

		it("shows no data-filled for an object value that serializes to an empty string", async () => {
			const emptyValue = { id: 1, label: "Empty option" };
			await render(SelectInField, {
				value: emptyValue,
				control: {
					itemToStringLabel: (item: { label: string }) => item.label,
					itemToStringValue: () => "",
				},
				items: [
					{ value: emptyValue, label: "Empty option" },
					{ value: { id: 2, label: "Option 1" }, label: "Option 1" },
				],
			});

			await expect.element(trigger()).not.toHaveAttribute("data-filled");
		});

		it.each([
			{ name: "multiple value is empty", control: { multiple: true } },
			{
				name: "multiple defaultValue is empty array",
				control: { multiple: true, defaultValue: [] },
			},
		])("shows data-filled only while items are chosen when $name", async ({ control }) => {
			await render(SelectInField, { control, items: SELECT_OPTION });
			await expect.element(trigger()).not.toHaveAttribute("data-filled");

			await userEvent.click(trigger());
			const option = page.getByRole("option", { name: "Option 1" });
			await userEvent.click(option);
			await expect.element(trigger()).toHaveAttribute("data-filled", "");

			await userEvent.click(option);
			await expect.element(trigger()).not.toHaveAttribute("data-filled");
		});

		it("stays focused and untouched while focus moves into the popup", async () => {
			const validateSpy = vi.fn(() => "error");
			await render(SelectInField, {
				root: { validationMode: "onBlur", validate: validateSpy },
				items: [{ value: "1", label: "Option 1" }],
			});

			await userEvent.click(trigger());
			await expect.element(page.getByRole("listbox")).toHaveFocus();

			expect(validateSpy.mock.calls.length).toBe(0);
			await expect.element(trigger()).toHaveAttribute("data-focused", "");
			await expect.element(trigger()).not.toHaveAttribute("data-touched");
			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");
		});

		it("validates in onBlur mode once focus leaves the open popup", async () => {
			const validateSpy = vi.fn(() => "error");
			await render(SelectInField, {
				root: { validationMode: "onBlur", validate: validateSpy },
				items: [{ value: "1", label: "Option 1" }],
			});
			await userEvent.click(trigger());
			await expect.element(page.getByRole("listbox")).toHaveFocus();

			await userEvent.tab();

			await expect.poll(() => validateSpy.mock.calls.length).toBe(1);
			await expect.element(trigger()).toHaveAttribute("data-touched", "");
			await expect.element(trigger()).not.toHaveAttribute("data-focused");
			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");
		});

		it("validates the object value itself when itemToStringValue is given", async () => {
			const items = [
				{ code: "US", label: "United States" },
				{ code: "CA", label: "Canada" },
			];
			const validateSpy = vi.fn((value: unknown) => {
				expect(value).toEqual(items[0]);
				return "error";
			});
			await render(SelectInField, {
				root: { validationMode: "onBlur", validate: validateSpy },
				control: {
					defaultValue: items[0],
					itemToStringLabel: (item: { label: string }) => item.label,
					itemToStringValue: (item: { code: string }) => item.code,
				},
				items: [],
			});
			await focusTrigger();

			await userEvent.tab();

			await expect.poll(() => validateSpy.mock.calls.length).toBe(1);
			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");
		});

		it("validates on submit, then on each item chosen with the keyboard", async () => {
			await render(SelectInForm, {
				root: { validate: (value: unknown) => (value === "2" ? "error" : null) },
				control: { required: true },
				items: [
					{ value: "1", label: "Option 1" },
					{ value: "2", label: "Option 2" },
				],
			});
			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");

			await userEvent.click(page.getByRole("button", { name: "Submit" }));
			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");

			// The invalid submit focused the trigger: ArrowDown opens on Option 1 (valid).
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(page.getByRole("option", { name: "Option 1" })).toHaveFocus();
			await userEvent.keyboard("{Enter}");
			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");

			await userEvent.click(trigger());
			await expect.element(page.getByRole("option", { name: "Option 1" })).toHaveFocus();
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");
			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(trigger());
			await expect.element(page.getByRole("option", { name: "Option 2" })).toHaveFocus();
			await userEvent.keyboard("{ArrowUp}");
			await userEvent.keyboard("{Enter}");
			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");
		});

		it("validates an item chosen with the keyboard in onChange mode", async () => {
			await render(SelectInField, {
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "1" ? "error" : null),
				},
				items: [{ value: "1", label: "Option 1" }],
			});
			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");

			await userEvent.click(trigger());
			// A press opens the popup in the next frame; a key sent before then is lost.
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");
		});

		it("validates again when the app changes its value in onChange mode", async () => {
			const validateSpy = vi.fn((value: unknown) => (value === "b" ? "error" : null));
			const screen = await render(SelectInField, {
				root: { validationMode: "onChange", validate: validateSpy, name: "flavor" },
				value: "a",
				items: [
					{ value: "a", label: "Option A" },
					{ value: "b", label: "Option B" },
				],
			});
			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");
			const initialCallCount = validateSpy.mock.calls.length;

			await screen.rerender({ value: "b" });

			await expect.poll(() => validateSpy.mock.lastCall?.[0]).toBe("b");
			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");
		});

		it("validates an item chosen with the keyboard once it is blurred in onBlur mode", async () => {
			await render(SelectInField, {
				root: {
					validationMode: "onBlur",
					validate: (value: unknown) => (value === "1" ? "error" : null),
				},
				items: [{ value: "1", label: "Option 1" }],
			});
			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");

			await userEvent.click(trigger());
			// A press opens the popup in the next frame; a key sent before then is lost.
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");
			await expect.element(trigger()).toHaveFocus();

			await userEvent.tab();

			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");
		});

		it("is named by a non-native Field.Label rendered after it", async () => {
			await render(SelectInField, { label: "after" });

			await expect
				.element(trigger())
				.toHaveAttribute("aria-labelledby", page.getByTestId("label").element().id);
		});

		it("is the target of Field.Label, whose click opens the select", async () => {
			await render(SelectInField, { labelText: "Font", items: FONTS });
			const label = page.getByTestId("label");

			await expect.element(label).toHaveAttribute("for", trigger().element().id);
			await expect
				.element(trigger())
				.toHaveAttribute("id", (label.element() as HTMLLabelElement).htmlFor);

			// Simulated: WebKit forwards a real click on a label to the trigger with `detail` 0, which
			// reads as a key press and focuses the first item instead of the popup.
			await simulatedUser.click(label.element());
			await expect.element(page.getByRole("listbox")).toHaveFocus();
		});

		it("is the target of Field.Label by its own id", async () => {
			await render(SelectInField, {
				labelText: "Font",
				triggerProps: { id: "x-id" },
				items: FONTS,
			});
			const label = page.getByTestId("label");
			await expect.element(trigger()).toHaveAttribute("id", "x-id");

			await expect.element(label).toHaveAttribute("for", trigger().element().id);
			await expect
				.element(trigger())
				.toHaveAttribute("id", (label.element() as HTMLLabelElement).htmlFor);

			// Simulated: WebKit forwards a real click on a label to the trigger with `detail` 0, which
			// reads as a key press and focuses the first item instead of the popup.
			await simulatedUser.click(label.element());
			await expect.element(page.getByRole("listbox")).toHaveFocus();
		});

		it("takes the root's id, which Field.Label points to", async () => {
			await render(SelectInField, { control: { id: "test-id" } });

			await expect.element(trigger()).toHaveAttribute("id", "test-id");
			await expect.element(page.getByTestId("label")).toHaveAttribute("for", "test-id");
		});

		it("is disabled by Field.Root", async () => {
			await render(SelectInField, { root: { disabled: true }, items: AB });

			await expect.element(trigger()).toHaveAttribute("disabled");
		});

		it("submits under the name Field.Root gives", async () => {
			const screen = await render(SelectInField, { root: { name: "field-select" }, items: AB });

			expect(hiddenInput(screen.container, "text")).toHaveAttribute("name", "field-select");
		});

		describe("with multiple", () => {
			it("loses data-dirty once its value is back to the initial one", async () => {
				await render(SelectInField, {
					control: { multiple: true, defaultOpen: true, defaultValue: ["a"] },
					items: AB,
				});
				const optionB = page.getByRole("option", { name: "b" });
				await expect.element(optionB).toBeVisible();
				await expect.element(trigger()).not.toHaveAttribute("data-dirty");

				await userEvent.click(optionB);
				await expect.element(trigger()).toHaveAttribute("data-dirty", "");
				await userEvent.click(optionB);
				await expect.element(trigger()).not.toHaveAttribute("data-dirty");
			});

			it("compares object values with isItemEqualToValue to drop data-dirty", async () => {
				const items = [
					{ value: "a", label: "a" },
					{ value: "b", label: "b" },
				];
				await render(SelectInField, {
					control: {
						multiple: true,
						defaultOpen: true,
						// A distinct object, equal to `items[0]` through `isItemEqualToValue`.
						defaultValue: [{ value: "a", label: "a" }],
						isItemEqualToValue: (a: { value: string }, b: { value: string }) => a.value === b.value,
					},
					items: items.map((item) => ({ value: item, label: item.label })),
				});
				const optionA = page.getByRole("option", { name: "a" });
				await expect.element(optionA).toBeVisible();
				await expect.element(trigger()).not.toHaveAttribute("data-dirty");

				await userEvent.click(optionA);
				await expect.element(trigger()).toHaveAttribute("data-dirty", "");
				await userEvent.click(optionA);
				await expect.element(trigger()).not.toHaveAttribute("data-dirty");
			});

			it("keeps data-dirty when the same values come back in another order", async () => {
				await render(SelectInField, {
					control: { multiple: true, defaultOpen: true, defaultValue: ["a", "b"] },
					items: AB,
				});
				const optionA = page.getByRole("option", { name: "a" });
				await expect.element(optionA).toBeVisible();
				await expect.element(trigger()).not.toHaveAttribute("data-dirty");

				// `['b']`, then `['b', 'a']`: the same values in another order stay dirty.
				await userEvent.click(optionA);
				await userEvent.click(optionA);

				await expect.element(trigger()).toHaveAttribute("data-dirty", "");
			});
		});
	});

	describe("in a Form", () => {
		it("hands onFormSubmit the text itemToStringValue gives an object value", async () => {
			const items = [
				{ code: "US", label: "United States" },
				{ code: "CA", label: "Canada" },
			];
			const handleFormSubmit = vi.fn();
			await render(SelectInForm, {
				form: { onFormSubmit: handleFormSubmit },
				root: { name: "country" },
				control: {
					defaultValue: items[0],
					itemToStringLabel: (item: { label: string }) => item.label,
					itemToStringValue: (item: { code: string }) => item.code,
				},
				items: items.map((item) => ({ value: item, label: item.label })),
			});

			await userEvent.click(page.getByRole("button", { name: "Submit" }));

			expect(handleFormSubmit.mock.calls.length).toBe(1);
			expect(handleFormSubmit.mock.calls[0]![0]).toEqual({ country: "US" });
		});

		it("shows the browser's own validation of a required select on submit", async () => {
			await render(SelectInForm, {
				root: { name: "test" },
				error: { match: "valueMissing" },
				errorText: "required",
				control: { required: true },
				items: [],
			});
			expect(page.getByTestId("error").query()).toBe(null);

			await userEvent.click(page.getByRole("button", { name: "Submit" }));

			await expect.element(page.getByTestId("error")).toHaveTextContent("required");
		});

		it("clears the Form's errors for it once the user chooses an item", async () => {
			await render(SelectInForm, {
				form: { errors: { select: "test" } },
				root: { name: "select" },
				items: AB,
			});
			await expect.element(page.getByTestId("error")).toHaveTextContent("test");
			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(trigger());
			await userEvent.click(page.getByRole("option", { name: "b" }));

			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");
			expect(page.getByTestId("error").query()).toBe(null);
		});

		it("validates again at once when the user chooses an item after an invalid submit", async () => {
			await render(SelectInForm, {
				root: { name: "select" },
				error: { match: "valueMissing" },
				errorText: "required",
				control: { required: true },
				items: AB,
			});
			await userEvent.click(page.getByRole("button", { name: "Submit" }));
			await expect.element(page.getByTestId("error")).toHaveTextContent("required");
			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(trigger());
			await userEvent.click(page.getByRole("option", { name: "b" }));

			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");
			expect(page.getByTestId("error").query()).toBe(null);
		});
	});
});

describe("Select in a Fieldset", () => {
	it("is disabled in a disabled Fieldset, outside a Field", async () => {
		const screen = await render(SelectInFieldset, { disabled: true });
		const trigger = screen.getByTestId("trigger");

		await expect.element(trigger).toHaveAttribute("data-disabled");
		await expect.element(trigger).toHaveAttribute("disabled");

		await userEvent.click(trigger, { force: true });

		await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
	});

	it("stays enabled in an enabled Fieldset", async () => {
		const screen = await render(SelectInFieldset, { disabled: false });
		const trigger = screen.getByTestId("trigger");

		await expect.element(trigger).not.toHaveAttribute("data-disabled");

		await userEvent.click(trigger);

		await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
	});
});
