// NumberField.Input as a user types and pastes into it: which text it takes, what number each
// text parses to in each locale and format, and what it reports.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { NumberField } from "#lib/components/number-field/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

/** Renders the demo and returns its input as an element, for its text and selection. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, props);
	const input = screen.getByRole("textbox");
	return { screen, input, element: input.element() as HTMLInputElement };
}

/** Focuses the input and selects its text, so a paste replaces it. */
async function selectAll(input: Locator) {
	await userEvent.click(input);
	(input.element() as HTMLInputElement).select();
}

describe("NumberField.Input", () => {
	it("throws a descriptive error when rendered outside NumberField.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(NumberField.Input as never)).rejects.toThrow(
				"Sohedra: <NumberField.Input> must be placed within <NumberField.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("has the textbox role", async () => {
		const { screen } = await setup();
		expect(screen.getByRole("textbox").query()).not.toBe(null);
	});

	it("drops a change made of non-numeric characters", async () => {
		const { input } = await setup();
		await userEvent.fill(input, "abc");
		await expect.element(input).toHaveValue("");
	});

	it("takes a change made of numeric characters", async () => {
		const { input } = await setup();
		await userEvent.fill(input, "123");
		await expect.element(input).toHaveValue("123");
	});

	it("ignores a change whose native default was already prevented", async () => {
		const onValueChange = vi.fn();
		const { input, element } = await setup({
			defaultValue: 5,
			onValueChange,
			inputProps: { oninput: (event: Event) => event.preventDefault() },
		});

		await userEvent.click(input);
		// A native `input` event isn't cancelable, so a cancelable one is dispatched for the
		// prevented default to stick.
		element.value = "9";
		dispatch(input, "input");

		await expect.element(input).toHaveValue("5");
		expect(onValueChange).not.toHaveBeenCalled();
	});

	describe("typing", () => {
		it("reports each change that parses while typing", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({ onValueChange, onValueCommitted });

			await userEvent.fill(input, "1");
			await userEvent.fill(input, "12");
			// '12.' parses, as 12
			await userEvent.fill(input, "12.");
			// '12.a' doesn't parse: nothing is reported
			await userEvent.fill(input, "12.a");

			expect(onValueChange.mock.calls.length).toBe(3);
			expect(onValueChange.mock.calls[0][0]).toBe(1);
			expect(onValueChange.mock.calls[1][0]).toBe(12);
			expect(onValueChange.mock.calls[2][0]).toBe(12);

			expect(onValueCommitted.mock.calls.length).toBe(0);
		});

		it("reports nothing for non-numeric text composed through an IME", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input, element } = await setup({ onValueChange, onValueCommitted });

			await userEvent.click(input);
			// Composition events: no real input composes in the tests.
			dispatch(input, "compositionstart");
			element.value = "n";
			dispatch(input, "input");
			element.value = "ni";
			dispatch(input, "input");
			dispatch(input, "compositionend");

			expect(onValueChange.mock.calls.length).toBe(0);

			// A Han numeral parses.
			await userEvent.fill(input, "一");
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(1);

			expect(onValueCommitted.mock.calls.length).toBe(0);
			await tabAway();
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(1);
		});

		it("reports a sign or a decimal point alone only once a digit makes it parse", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({ onValueChange, onValueCommitted, min: -10 });

			await userEvent.fill(input, "-");
			await userEvent.fill(input, ".");
			// '0.' parses, as 0
			await userEvent.fill(input, "0.");
			await userEvent.fill(input, "-1");
			await userEvent.fill(input, "-1.5");

			expect(onValueChange.mock.calls.length).toBe(3);
			expect(onValueChange.mock.calls[0][0]).toBe(0);
			expect(onValueChange.mock.calls[1][0]).toBe(-1);
			expect(onValueChange.mock.calls[2][0]).toBe(-1.5);

			// No commit until blur
			expect(onValueCommitted.mock.calls.length).toBe(0);

			await tabAway();
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(-1.5);
		});

		it("lets a decimal point through while it replaces a selection", async () => {
			const { input, element } = await setup({ defaultValue: 12.3, locale: "en-US" });
			await userEvent.click(input);

			const decimalIndex = element.value.indexOf(".");
			expect(decimalIndex).toBeGreaterThan(-1);
			element.setSelectionRange(1, decimalIndex + 2);

			// The case is whether the key's default is kept, which no real key press reports.
			const keydownResult = dispatch(input, "keydown", { key: "." });
			expect(keydownResult).toBe(true);
		});

		it("takes group separators while typing and parses as the text grows", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const groupSeparator =
				new Intl.NumberFormat().formatToParts(10000).find((part) => part.type === "group")?.value ??
				"";
			expect(groupSeparator).not.toBe("");

			const { input } = await setup({ onValueChange, onValueCommitted });

			await userEvent.fill(input, "1");
			await userEvent.fill(input, `1${groupSeparator}`);
			await userEvent.fill(input, `1${groupSeparator}2`);
			await userEvent.fill(input, `1${groupSeparator}23`);
			await userEvent.fill(input, `1${groupSeparator}234`);

			expect(onValueChange.mock.calls.length).toBe(5);
			expect(onValueChange.mock.calls[0][0]).toBe(1);
			expect(onValueChange.mock.calls[1][0]).toBe(1);
			expect(onValueChange.mock.calls[2][0]).toBe(12);
			expect(onValueChange.mock.calls[3][0]).toBe(123);
			expect(onValueChange.mock.calls[4][0]).toBe(1234);

			expect(onValueCommitted.mock.calls.length).toBe(0);
			await tabAway();
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(1234);
		});

		it("parses the locale's decimal separator while typing (de-DE)", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({ onValueChange, onValueCommitted, locale: "de-DE" });

			await userEvent.fill(input, "1");
			await userEvent.fill(input, "1,");
			await userEvent.fill(input, "1,5");

			expect(onValueChange.mock.calls.length).toBe(3);
			expect(onValueChange.mock.calls[0][0]).toBe(1);
			expect(onValueChange.mock.calls[1][0]).toBe(1);
			expect(onValueChange.mock.calls[2][0]).toBe(1.5);

			await tabAway();
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(1.5);
		});

		it("parses percent text while typing and commits the fraction", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({
				onValueChange,
				onValueCommitted,
				format: { style: "percent" },
			});

			// Digits in percent style stand for a fraction (12 -> 0.12), with or without the sign
			await userEvent.fill(input, "12");
			await userEvent.fill(input, "12%");

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[0][0]).toBe(0.12);
			expect(onValueChange.mock.calls[1][0]).toBe(0.12);
			expect(onValueCommitted.mock.calls.length).toBe(0);

			await tabAway();
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(0.12);
		});

		it("parses a percent sign typed between digits (1%2 -> 12%)", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({
				defaultValue: 0.01,
				format: { style: "percent" },
				locale: "en-US",
				onValueCommitted,
			});
			await expect.element(input).toHaveValue("1%");

			// Typing `2` after the rendered `1%` yields `1%2`, which must reformat to `12%` on blur.
			await userEvent.fill(input, "1%2");
			await tabAway();

			await expect.element(input).toHaveValue("12%");
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(0.12);
		});

		it("takes the currency symbol while typing and parses the number", async () => {
			const onValueChange = vi.fn();
			const format: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };
			const formatter = new Intl.NumberFormat(undefined, format);
			const parts = formatter.formatToParts(12345);
			const groupSeparator = parts.find((part) => part.type === "group")?.value ?? "";
			expect(groupSeparator).not.toBe("");

			function formatPartialValue(value: string) {
				let valueInserted = false;
				return parts
					.map((part) => {
						if (["integer", "group", "decimal", "fraction"].includes(part.type)) {
							if (!valueInserted) {
								valueInserted = true;
								return value;
							}
							return "";
						}
						return part.value;
					})
					.join("");
			}

			const { input } = await setup({ onValueChange, format });

			await userEvent.fill(input, formatPartialValue("1"));
			await userEvent.fill(input, formatPartialValue(`1${groupSeparator}2`));

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[0][0]).toBe(1);
			expect(onValueChange.mock.calls[1][0]).toBe(12);
		});

		it("takes a currency symbol of several characters while typing (pt-BR BRL)", async () => {
			const onValueChange = vi.fn();
			const format: Intl.NumberFormatOptions = { style: "currency", currency: "BRL" };
			const { input } = await setup({
				defaultValue: 1234.56,
				locale: "pt-BR",
				format,
				onValueChange,
			});
			const formatted = new Intl.NumberFormat("pt-BR", format).format(1234.56);

			// A trailing digit: every keystroke used to be refused, as the multi-character `R$` symbol
			// failed the per-character check of a change.
			await userEvent.fill(input, `${formatted}7`);

			await expect.element(input).toHaveValue(`${formatted}7`);
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(1234.567);
		});

		it("takes a unit symbol of several characters while typing (km/h)", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({
				locale: "en-US",
				format: { style: "unit", unit: "kilometer-per-hour" },
				onValueChange,
			});

			// The `km/h` unit must not block editing the numeric region.
			await userEvent.fill(input, "1 km/h");
			await userEvent.fill(input, "12 km/h");

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[0][0]).toBe(1);
			expect(onValueChange.mock.calls[1][0]).toBe(12);
		});

		it("takes exponent separators while typing (scientific notation)", async () => {
			const onValueChange = vi.fn();
			const format: Intl.NumberFormatOptions = { notation: "scientific" };
			const { input } = await setup({ locale: "en-US", format, onValueChange });

			// `1.5E3` parses to 1500 rather than being refused for the `E` separator.
			await userEvent.fill(input, "1.5E3");

			await expect.element(input).toHaveValue("1.5E3");
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(1500);
		});

		it("ignores bidi and format control characters in the text (RTL exponent signs)", async () => {
			const onValueChange = vi.fn();
			const format: Intl.NumberFormatOptions = { notation: "scientific" };
			const { input } = await setup({ locale: "en-US", format, onValueChange });

			// RTL locales (fa-IR) put a U+200E LEFT-TO-RIGHT MARK around the exponent sign in
			// scientific notation. One is put into an otherwise valid value, so the case doesn't
			// depend on the ICU version: the check must ignore the control character.
			await userEvent.fill(input, "5E‎-1");

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(0.5);
		});

		it("lets the trailing currency symbol after a locale literal be deleted", async () => {
			const onValueChange = vi.fn();
			const format: Intl.NumberFormatOptions = {
				style: "currency",
				currency: "EUR",
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			};
			const formatter = new Intl.NumberFormat("de-DE", format);
			const { input } = await setup({
				defaultValue: 12.34,
				locale: "de-DE",
				format,
				onValueChange,
			});
			const formatted = formatter.format(12.34);
			const withoutCurrency = formatted.replace("€", "");

			await userEvent.fill(input, withoutCurrency);

			await expect.element(input).toHaveValue(withoutCurrency);
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(12.34);
		});

		it("lets Backspace remove a trailing currency symbol that follows a locale literal", async () => {
			const onValueChange = vi.fn();
			const format: Intl.NumberFormatOptions = {
				style: "currency",
				currency: "EUR",
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			};
			const formatter = new Intl.NumberFormat("de-DE", format);
			const { input } = await setup({
				defaultValue: 12.34,
				locale: "de-DE",
				format,
				onValueChange,
			});
			const formatted = formatter.format(12.34);
			const afterBackspace = formatted.slice(0, -1);

			await userEvent.click(input);

			// The case is whether Backspace keeps its default, which no real key press reports; the
			// text it leaves is then typed.
			const keydownResult = dispatch(input, "keydown", { key: "Backspace" });
			expect(keydownResult).toBe(true);

			await userEvent.fill(input, afterBackspace);

			await expect.element(input).toHaveValue(afterBackspace);
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(12.34);
		});

		it("commits nothing on blur for text that doesn't parse", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({ onValueCommitted });

			await userEvent.fill(input, ".");
			await expect.element(input).toHaveValue(".");
			await tabAway();

			expect(onValueCommitted.mock.calls.length).toBe(0);
		});
	});

	describe("numerals and signs of other scripts", () => {
		it("takes Persian digits typed on the keyboard", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });

			await userEvent.type(input, "۱۲۳");

			expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(123);
		});

		it.each([
			["Persian", "۱۲۳", 123],
			["Arabic-Indic", "١٢٣", 123],
			["fullwidth", "１２３", 123],
			["Han", "一二三", 123],
		] as const)("takes pasted %s numerals", async (_label, text, value) => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 0, onValueChange });

			await selectAll(input);
			pasteText(input, text);

			await expect.element(input).toHaveValue(text);
			expect(onValueChange.mock.lastCall?.[0]).toBe(value);
			expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.inputPaste);
		});

		it("refuses pasted characters that aren't part of a number", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 12, onValueChange });

			await selectAll(input);
			pasteText(input, "abc");

			await expect.element(input).toHaveValue("12");
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("parses Persian digits and separators", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });

			// ۱۲٫۳۴ => 12.34
			await userEvent.fill(input, "۱۲٫۳۴");

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(12.34);
		});

		it("parses Persian digits with Arabic group and decimal separators", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });

			// ۱۲٬۳۴۵٫۶۷ => 12345.67
			await userEvent.fill(input, "۱۲٬۳۴۵٫۶۷");

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(12345.67);
		});

		it("parses fullwidth digits and punctuation", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });

			await userEvent.fill(input, "１，２３４．５６");

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(1234.56);
		});

		it("parses percent and permille signs of other scripts in a percent format", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({
				value: null,
				format: { style: "percent" },
				onValueChange,
			});

			await userEvent.fill(input, "١٢٪");

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(0.12);

			await userEvent.fill(input, "12؉");
			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[1][0]).toBe(0.012);
		});

		it("drops percent and permille signs outside a percent format", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ onValueChange });

			await userEvent.fill(input, "12");
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(12);

			await userEvent.fill(input, "12%");
			await userEvent.fill(input, "12‰");

			expect(onValueChange.mock.calls.length).toBe(1);
			await expect.element(input).toHaveValue("12");
		});

		it("parses a trailing Unicode minus", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });

			await userEvent.fill(input, "1234−");

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(-1234);
		});

		it("refuses negatives in parentheses", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });

			await userEvent.fill(input, "(1,234.5)");

			expect(onValueChange.mock.calls.length).toBe(0);
			await expect.element(input).toHaveValue("");
		});

		it("collapses the extra dots of text mixing locales", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });

			await userEvent.fill(input, "1.234.567.89");

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(1234567.89);
		});

		it("keeps the default of a composition key (IME)", async () => {
			const { input } = await setup();
			await userEvent.click(input);

			// keyCode 229 marks a composition key, which no real input sends in the tests. The key
			// would be blocked otherwise, so only the composition bypass lets it through.
			expect(dispatch(input, "keydown", { key: "a", keyCode: 229 })).toBe(true);
		});
	});

	describe("pasting", () => {
		it("takes a pasted number", async () => {
			const { input } = await setup();

			await userEvent.click(input);
			pasteText(input, "123");
			await expect.element(input).toHaveValue("123");
		});

		it("refuses pasted text that isn't a number", async () => {
			const { input } = await setup();

			await userEvent.click(input);
			pasteText(input, "abc");
			await expect.element(input).toHaveValue("");
			await tabAway();
			await expect.element(input).toHaveValue("");
		});

		it("ignores a paste that doesn't parse to a number", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 1, onValueChange });

			await selectAll(input);
			pasteText(input, "abc");

			await expect.element(input).toHaveValue("1");
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("pastes nothing into a read-only field", async () => {
			const { input } = await setup({ defaultValue: 1, readOnly: true });

			await selectAll(input);
			pasteText(input, "9");

			await expect.element(input).toHaveValue("1");
		});

		it("inserts the pasted text at the caret instead of replacing the whole value", async () => {
			const onValueChange = vi.fn();
			const { input, element } = await setup({ defaultValue: 123, onValueChange });

			await userEvent.click(input);
			element.setSelectionRange(3, 3);
			pasteText(input, "5");

			await expect.element(input).toHaveValue("1235");
			expect(onValueChange.mock.lastCall?.[0]).toBe(1235);
		});

		it("replaces the selected range when pasting over a selection", async () => {
			const { input, element } = await setup({ defaultValue: 123 });

			await userEvent.click(input);
			element.setSelectionRange(1, 2);
			pasteText(input, "9");

			await expect.element(input).toHaveValue("193");
		});

		it("keeps the caret just after the pasted text", async () => {
			const { input, element } = await setup({ defaultValue: 123 });

			await userEvent.click(input);
			element.setSelectionRange(1, 2);
			pasteText(input, "9");

			await expect.element(input).toHaveValue("193");
			expect(element.selectionStart).toBe(2);
			expect(element.selectionEnd).toBe(2);
		});

		it("warns in development when the clipboard text can't be read", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				const { input } = await setup({ defaultValue: 12 });
				await userEvent.click(input);

				const pasteEvent = new Event("paste", { bubbles: true, cancelable: true });
				Object.defineProperty(pasteEvent, "clipboardData", {
					value: {
						getData() {
							throw new DOMException("Blocked", "SecurityError");
						},
					},
				});
				dispatch(input, pasteEvent);

				await expect.element(input).toHaveValue("12");
				expect(pasteEvent.defaultPrevented).toBe(false);
				expect(warnSpy).toHaveBeenCalledTimes(1);
				expect(warnSpy.mock.calls[0]?.[0]).toContain(
					"Sohedra: <NumberField.Input> could not read clipboard text during paste handling.",
				);
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("reports the unchanged value once for a paste with no clipboard data", async () => {
			const onValueChange = vi.fn();
			const { input, element } = await setup({ defaultValue: 12, onValueChange });

			await userEvent.click(input);
			element.setSelectionRange(element.value.length, element.value.length);

			pasteText(input, null);

			// Missing clipboard text splices an empty string in, so the text is unchanged. The paste
			// still marks the input dirty, and direct-entry reasons report even when the number is
			// unchanged, so exactly one `input-paste` change is reported with the current value.
			await expect.element(input).toHaveValue("12");
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(12);
			expect(onValueChange.mock.calls[0][1].reason).toBe(REASONS.inputPaste);
		});
	});
});
