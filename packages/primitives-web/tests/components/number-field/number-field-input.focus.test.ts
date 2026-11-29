// NumberField.Input on focus and blur: the blur that commits the typed text, clamps and rounds it
// and formats it again; the number it keeps through focus and blur without edits; the selection on
// focus; and focus and blur whose default a user's handler prevents.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";
import NumberFieldInField from "./fixtures/number-field-in-field.svelte";
import NumberFieldInForm from "./fixtures/number-field-in-form.svelte";

/** Renders the demo and returns its input. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, props);
	const input = screen.getByRole("textbox");
	return { screen, input, element: input.element() as HTMLInputElement };
}

/** The demo with its value held by the test's parent, starting empty, and its input focused. */
async function setupControlled(
	format: Intl.NumberFormatOptions,
	locale: Intl.LocalesArgument = "en-US",
	rootProps: { min?: number; max?: number; allowOutOfRange?: boolean } = {},
) {
	const onValueChange = vi.fn();
	const onValueCommitted = vi.fn();
	const { input } = await setup({
		value: null,
		onValueChange,
		onValueCommitted,
		format,
		locale,
		...rootProps,
	});
	await userEvent.click(input);
	return { input, onValueChange, onValueCommitted };
}

/** Focuses the input and blurs it again without an edit. */
async function focusAndBlur(input: Parameters<typeof userEvent.click>[0]) {
	await userEvent.click(input);
	await tabAway();
}

describe("NumberField.Input", () => {
	describe("on blur", () => {
		it("formats the text only on blur", async () => {
			const { input } = await setup();
			await userEvent.fill(input, "1234");
			await expect.element(input).toHaveValue("1234");
			await tabAway();
			await expect.element(input).toHaveValue((1234).toLocaleString());
		});

		it("commits the number clamped to min", async () => {
			const { input } = await setup({ min: 0 });
			await userEvent.fill(input, "-1");
			await expect.element(input).toHaveValue("-1");
			await tabAway();
			await expect.element(input).toHaveValue("0");
		});

		it("commits the number clamped to max", async () => {
			const { input } = await setup({ max: 0 });
			await userEvent.fill(input, "1");
			await expect.element(input).toHaveValue("1");
			await tabAway();
			await expect.element(input).toHaveValue("0");
		});

		it("doesn't snap the number to the step", async () => {
			const { input } = await setup({ step: 0.5, snapOnStep: true });
			// 1.3 is off the 0.5 step grid, so any snapping on blur would change it.
			await userEvent.fill(input, "1.3");
			await expect.element(input).toHaveValue("1.3");
			await tabAway();
			await expect.element(input).toHaveValue((1.3).toLocaleString());
		});

		it("commits a number off the step grid that starts at min", async () => {
			const { input } = await setup({ min: 2, step: 2 });
			await userEvent.fill(input, "3");
			await expect.element(input).toHaveValue("3");
			await tabAway();
			await expect.element(input).toHaveValue("3");
		});

		it("keeps the default format on the first blur after a change from outside", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: null, valueFixed: true, onValueChange });

			await screen.rerender({ value: 1.23456 });
			await expect.element(input).toHaveValue((1.23456).toLocaleString());

			await focusAndBlur(input);

			// A focus and blur without edits must not parse the rounded text again and overwrite the
			// number: the text is only its format.
			await expect.element(input).toHaveValue((1.23456).toLocaleString());
			expect(onValueChange.mock.calls.length).toBe(0);
		});

		it("shows a value set from outside after an increment", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: 0, onValueChange, external: 1.23456 });

			await expect.element(input).toHaveValue("0");

			await userEvent.click(screen.getByRole("button", { name: "Increase" }));

			await expect.element(input).toHaveValue("1");
			expect(onValueChange.mock.calls.length).toBe(1);

			await userEvent.click(screen.getByRole("button", { name: "external" }));

			await expect.element(input).toHaveValue((1.23456).toLocaleString());
		});

		it("shows a value set from outside after a decrement", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: 5, onValueChange, external: 2.98765 });

			await expect.element(input).toHaveValue("5");

			await userEvent.click(screen.getByRole("button", { name: "Decrease" }));

			await expect.element(input).toHaveValue("4");
			expect(onValueChange.mock.calls.length).toBe(1);

			await userEvent.click(screen.getByRole("button", { name: "external" }));

			await expect.element(input).toHaveValue((2.98765).toLocaleString());
		});

		it("takes typing after the default format a blur showed", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: null, valueFixed: true, onValueChange });

			await screen.rerender({ value: 1.23456 });
			await expect.element(input).toHaveValue((1.23456).toLocaleString());

			await focusAndBlur(input);
			await expect.element(input).toHaveValue((1.23456).toLocaleString());

			await userEvent.clear(input);
			await userEvent.keyboard("1.234567");
			await expect.element(input).toHaveValue("1.234567");

			await tabAway();
			await expect.element(input).toHaveValue((1.234567).toLocaleString());
		});

		it("formats the text to its default canonical form", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: null, valueFixed: true, onValueChange });

			await screen.rerender({ value: 1.23456 });
			await expect.element(input).toHaveValue((1.23456).toLocaleString());

			await userEvent.clear(input);
			await userEvent.keyboard("1.23456000");
			await expect.element(input).toHaveValue("1.23456000");

			await tabAway();
			await expect.element(input).toHaveValue((1.23456).toLocaleString());
		});

		it("keeps the default format through several focus and blur cycles", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: null, valueFixed: true, onValueChange });

			await screen.rerender({ value: 1.23456789 });
			await expect.element(input).toHaveValue((1.23456789).toLocaleString());

			await focusAndBlur(input);

			await expect.element(input).toHaveValue((1.23456789).toLocaleString());
			expect(onValueChange.mock.calls.length).toBe(0);

			await focusAndBlur(input);

			// Repeated blurs without edits keep the full-precision number; only the text stays
			// formatted to the Intl default.
			await expect.element(input).toHaveValue((1.23456789).toLocaleString());
			expect(onValueChange.mock.calls.length).toBe(0);
		});

		it("formats text that parses to the current value but reads differently", async () => {
			const onValueChange = vi.fn();
			const { screen, input, element } = await setup({
				value: null,
				valueFixed: true,
				onValueChange,
			});

			await screen.rerender({ value: 1.5 });
			await expect.element(input).toHaveValue((1.5).toLocaleString());

			await userEvent.clear(input);
			await userEvent.keyboard("1.50");
			await expect.element(input).toHaveValue("1.50");

			await tabAway();
			expect(element.value).toMatch(/^1[.,]5/);
		});

		it("formats a value set from outside while the user types", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({
				value: null,
				onValueChange,
				external: 3.14159265,
				externalLabel: "set pi",
			});

			await userEvent.click(input);
			await userEvent.keyboard("2.7");
			await expect.element(input).toHaveValue("2.7");

			await userEvent.click(screen.getByRole("button", { name: "set pi" }));

			await expect.element(input).toHaveValue((3.14159265).toLocaleString());

			await userEvent.click(input);
			await tabAway();
			await expect.element(input).toHaveValue((3.14159265).toLocaleString());
		});

		it("rounds to an explicit maximumFractionDigits", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({
				value: null,
				valueFixed: true,
				onValueChange,
				format: { maximumFractionDigits: 2 },
			});

			await screen.rerender({ value: 1.23456 });
			await expect.element(input).toHaveValue((1.23).toLocaleString());

			await focusAndBlur(input);

			await expect.element(input).toHaveValue((1.23).toLocaleString());
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(1.23);
		});

		it.each([
			["en-US", "1.239"],
			["fr-FR", "1,239"],
			["ar-EG", "١٫٢٣٩"],
		] as const)(
			"rounds to an explicit maximumFractionDigits with its roundingMode in %s",
			async (locale, inputText) => {
				const format = { maximumFractionDigits: 2, roundingMode: "floor" } as const;
				const { input, onValueChange } = await setupControlled(format, locale);

				await userEvent.keyboard(inputText);
				await tabAway();

				expect(onValueChange.mock.lastCall?.[0]).toBe(1.23);
				await expect
					.element(input)
					.toHaveValue(new Intl.NumberFormat(locale, format).format(1.239));
			},
		);

		it("doesn't throw when the format uses roundingIncrement with fixed fraction digits", async () => {
			const format = {
				minimumFractionDigits: 1,
				maximumFractionDigits: 1,
				roundingIncrement: 5,
			} as const;
			const { input } = await setup({ defaultValue: 1.2, format });
			const expectedValue = new Intl.NumberFormat(undefined, format).format(1.2);

			await expect.element(input).toHaveValue(expectedValue);

			await focusAndBlur(input);

			await expect.element(input).toHaveValue(expectedValue);
		});

		it("commits a value rounded by roundingIncrement", async () => {
			const format = {
				minimumFractionDigits: 1,
				maximumFractionDigits: 1,
				roundingIncrement: 5,
			} as const;
			const { input, onValueChange, onValueCommitted } = await setupControlled(format);

			await userEvent.keyboard("1.26");
			expect(onValueCommitted).not.toHaveBeenCalled();

			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(1.5);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.5);
			await expect.element(input).toHaveValue(new Intl.NumberFormat("en-US", format).format(1.26));
		});

		it("commits a value rounded to significant digits", async () => {
			const format = { maximumSignificantDigits: 3, roundingMode: "floor" } as const;
			const { input, onValueChange, onValueCommitted } = await setupControlled(format);

			await userEvent.keyboard("12345");
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(12300);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(12300);
			await expect.element(input).toHaveValue(new Intl.NumberFormat("en-US", format).format(12345));
		});

		it("keeps a tiny percent rounded to significant digits", async () => {
			const format = { style: "percent", maximumSignificantDigits: 2 } as const;
			const { input, onValueChange, onValueCommitted } = await setupControlled(format);

			await userEvent.keyboard("0.0001234%");
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(0.0000012);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.0000012);
			await expect
				.element(input)
				.toHaveValue(new Intl.NumberFormat("en-US", format).format(0.000001234));
		});

		it("commits a value rounded by roundingMode without an explicit precision", async () => {
			const format = { minimumIntegerDigits: 1, roundingMode: "floor" } as const;
			const { input, onValueChange, onValueCommitted } = await setupControlled(format);

			await userEvent.keyboard("1.2399");
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(1.239);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.239);
			await expect
				.element(input)
				.toHaveValue(new Intl.NumberFormat("en-US", format).format(1.2399));
		});

		it("formats a controlled value with the rounding options after an outside change", async () => {
			const format = { minimumIntegerDigits: 1, roundingMode: "floor" } as const;
			const { screen, input } = await setup({ value: null, valueFixed: true, format });

			await screen.rerender({ value: 1.2399 });

			await expect
				.element(input)
				.toHaveValue(new Intl.NumberFormat(undefined, format).format(1.2399));
		});

		it.each([
			["percent", { style: "percent", maximumFractionDigits: 2, roundingMode: "floor" }, 0.0123],
			[
				"percent with min-only precision",
				{ style: "percent", minimumFractionDigits: 2, roundingMode: "floor" },
				0.0123,
			],
			[
				"unit percent",
				{ style: "unit", unit: "percent", maximumFractionDigits: 2, roundingMode: "floor" },
				1.23,
			],
		] as const)("rounds %s values", async (_, format, expectedValue) => {
			const { input, onValueChange } = await setupControlled(format);

			await userEvent.keyboard("1.239%");
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(expectedValue);
			await expect.element(input).toHaveValue("1.23%");
		});

		it("parses a percent whose sign comes first in the locale", async () => {
			const format = { style: "percent", maximumFractionDigits: 2 } as const;
			const formatted = new Intl.NumberFormat("tr-TR", format).format(0.0123);
			const { input, onValueChange, onValueCommitted } = await setupControlled(format, "tr-TR");

			await userEvent.fill(input, formatted);
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(0.0123);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.0123);
			await expect.element(input).toHaveValue(formatted);
		});

		it("keeps an exact percent precision boundary with a directional roundingMode", async () => {
			const format = { style: "percent", maximumFractionDigits: 2, roundingMode: "floor" } as const;
			const { input, onValueChange, onValueCommitted } = await setupControlled(format);

			await userEvent.keyboard("0.46%");
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(0.0046);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.0046);
			await expect.element(input).toHaveValue("0.46%");
		});

		it("keeps a high-precision percent boundary with a directional roundingMode", async () => {
			const format = {
				style: "percent",
				maximumFractionDigits: 16,
				roundingMode: "floor",
			} as const;
			const { input, onValueChange, onValueCommitted } = await setupControlled(format);

			await userEvent.keyboard("0.46%");
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(0.0046);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.0046);
			await expect.element(input).toHaveValue("0.46%");
		});

		it("commits the clamped value when rounding crosses a bound", async () => {
			const format = { style: "percent", maximumFractionDigits: 2 } as const;
			const { onValueChange, onValueCommitted } = await setupControlled(format, "en-US", {
				max: 0.01235,
			});

			await userEvent.keyboard("1.236%");
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(0.01235);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.01235);
		});

		it("rounds currency values without scaling them as a percent", async () => {
			const format = {
				style: "currency",
				currency: "USD",
				maximumFractionDigits: 2,
				roundingMode: "floor",
			} as const;
			const { input, onValueChange } = await setupControlled(format);

			await userEvent.keyboard("1.239");
			await tabAway();

			expect(onValueChange.mock.lastCall?.[0]).toBe(1.23);
			await expect.element(input).toHaveValue(new Intl.NumberFormat("en-US", format).format(1.239));
		});

		it("commits nothing for text that overflows as it parses", async () => {
			const format = { style: "percent", maximumFractionDigits: 2, roundingMode: "floor" } as const;
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({ format, onValueChange, onValueCommitted });
			const formattedOverflow = new Intl.NumberFormat(undefined, format).format(Number.MAX_VALUE);

			await userEvent.fill(input, formattedOverflow);
			await tabAway();

			expect(onValueChange).not.toHaveBeenCalled();
			expect(onValueCommitted).not.toHaveBeenCalled();
			await expect.element(input).toHaveValue(formattedOverflow);
		});

		it("commits nothing when the blur's change is canceled", async () => {
			const onValueChange = vi.fn((_nextValue, details: { cancel: () => void }) => {
				details.cancel();
			});
			const onValueCommitted = vi.fn();
			const { input } = await setup({
				value: 0,
				valueFixed: true,
				format: { maximumFractionDigits: 2 },
				onValueChange,
				onValueCommitted,
			});

			await userEvent.fill(input, "1.239");
			await tabAway();

			expect(onValueCommitted).not.toHaveBeenCalled();
			await expect.element(input).toHaveValue("1.239");
		});

		it("keeps the number's full precision while the text takes the default format", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({ value: null, onValueChange, onValueCommitted });

			await userEvent.click(input);
			await userEvent.keyboard("1.23456");
			await expect.element(input).toHaveValue("1.23456");

			// Without explicit rounding options the number keeps full precision rather than being
			// cut to the Intl default of 3 fraction digits for the text.
			expect(onValueChange.mock.lastCall?.[0]).toBe(1.23456);

			await tabAway();

			expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.23456);
			await expect.element(input).toHaveValue((1.23456).toLocaleString());
		});

		it("keeps values typed with more than 15 significant digits", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({ value: null, onValueChange, onValueCommitted });

			await userEvent.click(input);
			// Typed text gets no rounding or cleanup beyond JavaScript's number parsing, so every
			// digit the resulting `number` can hold is kept (here all 16 typed digits).
			await userEvent.keyboard("1.234567890123456");
			await expect.element(input).toHaveValue("1.234567890123456");
			expect(onValueChange.mock.lastCall?.[0]).toBe(1.234567890123456);

			await tabAway();

			expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.234567890123456);
			await expect.element(input).toHaveValue((1.234567890123456).toLocaleString());
		});

		it("keeps full precision through focus and blur without edits, and steps from it", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { screen, input } = await setup({ value: null, onValueChange, onValueCommitted });

			await userEvent.click(input);
			await userEvent.keyboard("1.23456");
			await tabAway();

			// The text rounds to the Intl default; the committed number keeps full precision.
			await expect.element(input).toHaveValue((1.23456).toLocaleString());
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.23456);

			// A focus and blur without edits must not parse the rounded text again and collapse the
			// number, so nothing new is committed.
			await focusAndBlur(input);
			expect(onValueCommitted.mock.calls.length).toBe(1);

			// Stepping advances from the full-precision number (2.23456), not the rounded text,
			// which would have given 2.235.
			await userEvent.click(screen.getByRole("button", { name: "Increase" }));
			expect(onValueChange.mock.lastCall?.[0]).toBe(2.23456);
		});

		it("commits the parsed value and formats the text for fr-FR", async () => {
			const onValueChange = vi.fn();
			const { input, element } = await setup({ locale: "fr-FR", onValueChange });

			await userEvent.fill(input, "1234,5");
			await expect.element(input).toHaveValue("1234,5");

			await tabAway();

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(1234.5);

			expect(element.value).toBe((1234.5).toLocaleString("fr-FR"));
		});
	});

	describe("a blur that commits nothing", () => {
		const cancel = (_value: number | null, details: { cancel(): void }) => details.cancel();
		const inField = { name: "quantity" };

		// Inside a Field, the blur renders the root again (touched, focused), which shows the
		// formatted value again. Outside a Field nothing does, so text that didn't commit stays.
		it("shows the value again inside a Field when the text doesn't parse", async () => {
			const screen = await render(NumberFieldInForm, { field: inField, defaultValue: 5 });
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "-");
			await expect.element(input).toHaveValue("-");
			await tabAway();

			await expect.element(input).toHaveValue("5");
		});

		it("shows the value again inside a Field when the blur's change is canceled", async () => {
			const screen = await render(NumberFieldInForm, {
				field: inField,
				defaultValue: 0,
				onValueChange: cancel,
			});
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "1.239");
			await expect.element(input).toHaveValue("1.239");
			await tabAway();

			await expect.element(input).toHaveValue("0");
		});

		it("keeps the text outside a Field", async () => {
			const { input } = await setup({ defaultValue: 5 });

			await userEvent.fill(input, "-");
			await tabAway();

			await expect.element(input).toHaveValue("-");
		});

		it("keeps the text outside a Field when the blur's change is canceled", async () => {
			const { input } = await setup({ defaultValue: 0, onValueChange: cancel });

			await userEvent.fill(input, "1.239");
			await tabAway();

			await expect.element(input).toHaveValue("1.239");
		});

		it("ignores an input event that leaves the text as it was", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({ value: 5, onValueChange, onValueCommitted });

			await userEvent.fill(input, "5");
			await tabAway();

			expect(onValueChange).not.toHaveBeenCalled();
			expect(onValueCommitted).not.toHaveBeenCalled();
		});
	});

	describe("on focus", () => {
		it("keeps the selection the browser set when focus moves into the input", async () => {
			const { input, element } = await setup({ defaultValue: 100 });

			// Tabbing into an input selects the whole value before the focus event fires.
			element.setSelectionRange(0, element.value.length);
			element.focus();
			await expect.element(input).toHaveFocus();

			expect(element.selectionStart).toBe(0);
			expect(element.selectionEnd).toBe(element.value.length);
		});

		describe("from the hidden input", () => {
			/** The hidden number input inside `container`. */
			function hiddenInput(container: HTMLElement) {
				const input = container.querySelector<HTMLInputElement>("input[aria-hidden][type=number]");
				if (!input) {
					throw new Error("Expected a hidden number input.");
				}
				return input;
			}

			// The hidden input is focused from a script: it is visually hidden and takes no real input.
			it("moves focus to the visible input", async () => {
				const { screen } = await setup({ defaultValue: 5 });

				hiddenInput(screen.container).focus();

				await expect.element(screen.getByRole("textbox")).toHaveFocus();
			});

			it("puts the caret at the end of the visible input", async () => {
				const { screen, input, element } = await setup({ defaultValue: 100 });
				element.setSelectionRange(0, 0);

				hiddenInput(screen.container).focus();

				await expect.element(input).toHaveFocus();
				expect(element.selectionStart).toBe(element.value.length);
				expect(element.selectionEnd).toBe(element.value.length);
			});

			it("keeps a selection the user's onfocus sets", async () => {
				const screen = await render(NumberFieldInField, {
					field: false,
					defaultValue: 100,
					input: {
						onfocus: (event: FocusEvent) => (event.currentTarget as HTMLInputElement).select(),
					},
				});
				const input = screen.getByRole("textbox");
				const element = input.element() as HTMLInputElement;

				hiddenInput(screen.container).focus();

				await expect.element(input).toHaveFocus();
				expect(element.selectionStart).toBe(0);
				expect(element.selectionEnd).toBe(element.value.length);
			});
		});
	});

	// A native focus or blur event can't be canceled, so a cancelable one is dispatched for a
	// user's prevented default to stick.
	describe("when a user's handler prevents the default", () => {
		it("doesn't mark the field focused when the focus default is prevented", async () => {
			const screen = await render(NumberFieldInField, {
				defaultValue: 1234,
				input: { onfocus: (event: FocusEvent) => event.preventDefault() },
			});

			dispatch(screen.getByRole("textbox"), "focus", { bubbles: false, cancelable: true });

			await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-focused");
		});

		it("doesn't format, touch or commit on blur when the blur default is prevented", async () => {
			const onValueCommitted = vi.fn();
			const screen = await render(NumberFieldInField, {
				onValueCommitted,
				input: { onblur: (event: FocusEvent) => event.preventDefault() },
			});
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "5.10");
			dispatch(input, "blur", { bubbles: false, cancelable: true });

			await expect.element(input).toHaveValue("5.10");
			await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-touched");
			expect(onValueCommitted).not.toHaveBeenCalled();
		});
	});
});
