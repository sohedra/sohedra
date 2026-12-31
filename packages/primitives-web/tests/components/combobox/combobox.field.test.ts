// Combobox (field): [data-touched]; [data-dirty]; removes [data-dirty] in multiple mode after
// returning to the initial value; removes [data-dirty] when an equal object value is reselected
// (different reference); keeps [data-dirty] when the same values are reselected in a different…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";

/** React Testing Library's `fireEvent.blur`, which also dispatches `focusout`. */
function blur(element: Element, init?: FocusEventInit) {
	dispatch(element, "focusout", init);
	dispatch(element, "blur", init);
}

/** React Testing Library's `fireEvent.focus`, which also dispatches `focusin`. */
function focus(element: Element) {
	dispatch(element, "focusin");
	dispatch(element, "focus");
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const ab = [
	{ value: "a", text: "a" },
	{ value: "b", text: "b" },
];

const selectOption = [
	{ value: "", text: "Select" },
	{ value: "1", text: "Option 1" },
];

const option1 = [{ value: "1", text: "Option 1" }];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("Field", () => {
		it("[data-touched]", async () => {
			await render(ComboboxFrame, {
				field: {},
				tree: { rendered: selectOption, withTrigger: true },
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();

			expect(input).not.toHaveAttribute("data-dirty");
			expect(trigger).not.toHaveAttribute("data-dirty");

			focus(input);
			blur(input);

			await settle();

			expect(input).toHaveAttribute("data-touched", "");
			expect(trigger).toHaveAttribute("data-touched", "");
		});

		it("[data-dirty]", async () => {
			await render(ComboboxFrame, {
				field: {},
				tree: { rendered: selectOption, withTrigger: true },
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();

			expect(input).not.toHaveAttribute("data-dirty");
			expect(trigger).not.toHaveAttribute("data-dirty");

			await userEvent.click(input);
			await settle();
			await wait(200);

			const option = page.getByRole("option", { name: "Option 1" }).element();

			// Arrow Down to focus the Option 1
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.click(option);
			await settle();

			expect(input).toHaveAttribute("data-dirty", "");
			expect(trigger).toHaveAttribute("data-dirty", "");
		});

		it("removes [data-dirty] in multiple mode after returning to the initial value", async () => {
			await render(ComboboxFrame, {
				field: {},
				tree: {
					rendered: ab,
					withTrigger: true,
					rootProps: { multiple: true, defaultOpen: true, defaultValue: ["a"] },
				},
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();
			const optionB = page.getByRole("option", { name: "b" }).element();

			expect(input).not.toHaveAttribute("data-dirty");
			expect(trigger).not.toHaveAttribute("data-dirty");

			await userEvent.click(optionB);

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("data-dirty", "");
			});
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("data-dirty", "");
			});

			await userEvent.click(optionB);

			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("data-dirty");
			});
			await vi.waitFor(() => {
				expect(trigger).not.toHaveAttribute("data-dirty");
			});
		});

		it("removes [data-dirty] when an equal object value is reselected (different reference)", async () => {
			type Option = { id: string; label: string };
			const options: Option[] = [
				{ id: "a", label: "a" },
				{ id: "b", label: "b" },
			];
			const optionLabel = (item: unknown) => (item as Option).label;

			await render(ComboboxFrame, {
				field: {},
				tree: {
					items: options,
					label: optionLabel,
					withInput: false,
					withTrigger: true,
					rootProps: {
						multiple: true,
						defaultOpen: true,
						// The initial value is a different object reference than the rendered items, equal
						// only by the `isItemEqualToValue` comparator.
						defaultValue: [{ id: "a", label: "a" }],
						itemToStringLabel: optionLabel,
						itemToStringValue: (item: Option) => item.id,
						isItemEqualToValue: (item: Option, value: Option) => item.id === value.id,
					},
				},
			});

			const trigger = page.getByTestId("trigger").element();

			expect(trigger).not.toHaveAttribute("data-dirty");

			await userEvent.click(page.getByRole("option", { name: "a" }).element());

			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("data-dirty", "");
			});

			// Reselecting adds the item's object, a different reference than the initial value. The
			// field only returns to pristine if the dirty check compares via the provided comparator
			// rather than by reference.
			await userEvent.click(page.getByRole("option", { name: "a" }).element());

			await vi.waitFor(() => {
				expect(trigger).not.toHaveAttribute("data-dirty");
			});
		});

		it("keeps [data-dirty] when the same values are reselected in a different order", async () => {
			await render(ComboboxFrame, {
				field: {},
				tree: {
					rendered: ab,
					withInput: false,
					withTrigger: true,
					rootProps: { multiple: true, defaultOpen: true, defaultValue: ["a", "b"] },
				},
			});

			const trigger = page.getByTestId("trigger").element();

			expect(trigger).not.toHaveAttribute("data-dirty");

			// Deselect 'a' -> ['b'].
			await userEvent.click(page.getByRole("option", { name: "a" }).element());
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("data-dirty", "");
			});

			// Reselect 'a' -> ['b', 'a']. The set matches the initial value but the order differs.
			// Order is significant (it is preserved in form submission and compared element-by-element),
			// so the field stays dirty.
			await userEvent.click(page.getByRole("option", { name: "a" }).element());
			expect(trigger).toHaveAttribute("data-dirty", "");
		});

		describe("[data-filled]", () => {
			it("adds [data-filled] attribute when filled", async () => {
				await render(ComboboxFrame, {
					field: {},
					tree: { rendered: selectOption, withTrigger: true },
				});

				const input = page.getByTestId("input").element();
				const trigger = page.getByTestId("trigger").element();

				expect(input).not.toHaveAttribute("data-filled");
				expect(trigger).not.toHaveAttribute("data-filled");

				await userEvent.click(input);
				await settle();
				await wait(200);

				const option = page.getByRole("option", { name: "Option 1" }).element();

				// Arrow Down to focus the Option 1
				await userEvent.keyboard("{ArrowDown}");
				await userEvent.click(option);
				await settle();

				expect(input).toHaveAttribute("data-filled", "");
				expect(trigger).toHaveAttribute("data-filled", "");

				await userEvent.click(input);

				await settle();

				const listbox = page.getByRole("listbox").element();

				expect(listbox).not.toHaveAttribute("data-filled");
			});

			it("adds [data-filled] attribute when already filled", async () => {
				await render(ComboboxFrame, {
					field: {},
					tree: { rendered: option1, withTrigger: true, rootProps: { defaultValue: "1" } },
				});

				const input = page.getByTestId("input").element();
				const trigger = page.getByTestId("trigger").element();

				expect(input).toHaveAttribute("data-filled");
				expect(trigger).toHaveAttribute("data-filled");
			});
		});

		it("does not mark as touched when focus moves into the popup", async () => {
			const validateSpy = vi.fn(() => "error");

			await render(ComboboxFrame, {
				field: { validationMode: "onBlur", validate: validateSpy },
				withOutsideAfter: true,
				tree: { rendered: option1, withInput: false, withTrigger: true },
			});

			const trigger = page.getByTestId("trigger").element();

			focus(trigger);
			dispatch(trigger, "click");

			await settle();

			const popup = page.getByRole("dialog").element();

			blur(trigger, { relatedTarget: popup });
			focus(popup);

			await settle();

			expect(validateSpy.mock.calls.length).toBe(0);
			expect(trigger).toHaveAttribute("data-focused", "");
			expect(trigger).not.toHaveAttribute("data-touched");
			expect(trigger).not.toHaveAttribute("aria-invalid");
		});

		it("validates when the popup is blurred", async () => {
			const validateSpy = vi.fn(() => "error");

			await render(ComboboxFrame, {
				field: { validationMode: "onBlur", validate: validateSpy },
				withOutsideAfter: true,
				tree: { rendered: option1, withInput: false, withTrigger: true },
			});

			const trigger = page.getByTestId("trigger").element();
			const outside = page.getByTestId("outside").element();

			// Changed at the pin (ca7a6c6b6): a real click, then a real Tab out of the popup.
			await userEvent.click(trigger);
			const popup = page.getByRole("dialog");
			await expect.element(popup).toHaveFocus();
			expect(validateSpy.mock.calls.length).toBe(0);

			await userEvent.keyboard("{Tab}");
			expect(outside).toHaveFocus();

			await vi.waitFor(() => {
				expect(validateSpy.mock.calls.length).toBe(1);
			});
			// The store commits the close before the Field's state updates land.
			await expect.element(trigger).toHaveAttribute("data-touched", "");
			expect(trigger).not.toHaveAttribute("data-focused");
			expect(trigger).toHaveAttribute("aria-invalid", "true");
		});

		it("[data-invalid]", async () => {
			await render(ComboboxFrame, {
				field: { invalid: true },
				tree: { rendered: option1, withTrigger: true },
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();

			expect(input).toHaveAttribute("data-invalid", "");
			expect(trigger).toHaveAttribute("data-invalid", "");
		});

		it("[data-valid]", async () => {
			await render(ComboboxFrame, {
				field: { validationMode: "onBlur" },
				tree: { rendered: option1, withTrigger: true, inputProps: { required: true } },
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();

			expect(input).not.toHaveAttribute("data-valid");
			expect(input).not.toHaveAttribute("data-invalid");
			expect(trigger).not.toHaveAttribute("data-valid");
			expect(trigger).not.toHaveAttribute("data-invalid");

			// Select an option to produce a valid value, then blur to commit
			focus(input);
			await userEvent.click(input);
			const option = await vi.waitFor(() =>
				page.getByRole("option", { name: "Option 1" }).element(),
			);

			await userEvent.click(option);
			blur(input);

			await vi.waitFor(() => expect(input).toHaveAttribute("data-valid", ""));
			expect(trigger).toHaveAttribute("data-valid", "");
			expect(input).not.toHaveAttribute("data-invalid");
			expect(trigger).not.toHaveAttribute("data-invalid");
		});

		it("prop: validate", async () => {
			await render(ComboboxFrame, {
				field: { validationMode: "onBlur", validate: () => "error" },
				tree: { rendered: [], withPortal: false },
			});

			const input = page.getByTestId("input").element();

			expect(input).not.toHaveAttribute("aria-invalid");

			focus(input);
			blur(input);

			await settle();

			expect(input).toHaveAttribute("aria-invalid", "true");
		});

		it("passes raw value to validate when itemToStringValue is provided", async () => {
			// Class instances, so the shim's `$state` props don't proxy them and the value the field
			// validates is the item itself.
			class Country {
				readonly code: string;
				readonly label: string;

				constructor(code: string, label: string) {
					this.code = code;
					this.label = label;
				}
			}
			const items = [new Country("US", "United States"), new Country("CA", "Canada")];
			const validateSpy = vi.fn((value: unknown) => {
				expect(value).toBe(items[0]);
				return "error";
			});

			await render(ComboboxFrame, {
				field: { validationMode: "onBlur", validate: validateSpy },
				tree: {
					items,
					label: (item: unknown) => (item as Country).label,
					withPortal: false,
					rootProps: {
						defaultValue: items[0],
						itemToStringLabel: (item: Country) => item.label,
						itemToStringValue: (item: Country) => item.code,
					},
				},
			});

			const input = page.getByTestId("input").element();

			focus(input);
			blur(input);

			await vi.waitFor(() => {
				expect(validateSpy.mock.calls.length).toBe(1);
			});
			expect(input).toHaveAttribute("aria-invalid", "true");
		});

		it("prop: validationMode=onSubmit", async () => {
			await render(ComboboxFrame, {
				sohedraForm: {},
				withSubmit: true,
				field: { validate: (value: unknown) => (value === "a" ? "error" : null) },
				tree: {
					rendered: ab,
					rootProps: { required: true },
					withClear: true,
					clearProps: { keepMounted: true },
				},
			});

			const input = page.getByTestId("input").element();
			expect(input).not.toHaveAttribute("aria-invalid");

			await userEvent.click(page.getByText("Submit", { exact: true }).element());
			expect(input).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(input);

			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			expect(input).not.toHaveAttribute("aria-invalid");

			const clear = page.getByTestId("clear").element();
			await userEvent.click(clear);

			expect(document.activeElement).toBe(input);
			await userEvent.keyboard("{Tab}");

			expect(input).toHaveAttribute("aria-invalid", "true");
		});

		it("prop: validationMode=onChange", async () => {
			await render(ComboboxFrame, {
				field: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "1" ? "error" : null),
				},
				tree: { rendered: option1 },
			});

			const input = page.getByTestId("input").element();

			expect(input).not.toHaveAttribute("aria-invalid");

			await userEvent.click(input);

			await settle();
			// A press opens the popup a moment later, which a busy browser can delay past the next key
			// (upstream: "flaky in real browser").
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-expanded", "true"));

			// Arrow Down to focus the Option 1
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			await vi.waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"));
		});

		it("prop: validationMode=onBlur", async () => {
			await render(ComboboxFrame, {
				field: {
					validationMode: "onBlur",
					validate: (value: unknown) => (value === "1" ? "error" : null),
				},
				fieldError: true,
				tree: { rendered: option1 },
			});

			const input = page.getByTestId("input").element();

			expect(input).not.toHaveAttribute("aria-invalid");

			await userEvent.click(input);

			await settle();
			// A press opens the popup a moment later, which a busy browser can delay past the next key
			// (upstream: "flaky in real browser").
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-expanded", "true"));

			// Arrow Down to focus the Option 1
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			// Selecting an item must not validate until the input is blurred.
			expect(input).not.toHaveAttribute("aria-invalid");

			blur(input);

			await settle();

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-invalid", "true");
			});
		});
	});
});
