// NumberField's typed and pasted text as its format reads it, from the Input to the Root's value and
// the submitted number: labels, signs and other numbering systems, keys an accounting format takes,
// space-grouped pastes, and steps from values with floating-point noise. The rules are core's.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import NumberFieldInForm from "./fixtures/number-field-in-form.svelte";

/** The field (every prop, named `amount` unless given) in a form; its input and submitted value. */
async function setup(props: Record<string, unknown> = {}) {
	const name = typeof props.name === "string" ? props.name : "amount";
	const screen = await render(NumberFieldInForm, { ...props, name });
	const input = document.querySelector<HTMLInputElement>("input:not([aria-hidden])")!;
	const form = document.querySelector<HTMLFormElement>('form[data-testid="form"]')!;
	return { screen, input, submitted: () => new FormData(form).get(name) };
}

/** Selects the first `text` in `input`'s value. */
function select(input: HTMLInputElement, text: string, offset = 0) {
	const start = input.value.indexOf(text) + offset;
	input.setSelectionRange(start, start + text.length - offset);
}

describe("NumberField", () => {
	describe("typing into a formatted value", () => {
		it("commits an edited negative pt-BR currency value on blur, and steps on from it", async () => {
			const format = { style: "currency", currency: "BRL" } as const;
			const formatter = new Intl.NumberFormat("pt-BR", format);
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input, submitted } = await setup({
				locale: "pt-BR",
				format,
				defaultValue: -13,
				onValueChange,
				onValueCommitted,
			});
			await userEvent.click(input);
			expect(input.value).toBe(formatter.format(-13));

			// Replaces the `3` in `-R$ 13,00`.
			select(input, "13", 1);
			await userEvent.keyboard("4");
			await vi.waitFor(() =>
				expect(onValueChange).toHaveBeenLastCalledWith(-14, expect.anything()),
			);
			await tabAway();

			expect(onValueCommitted).toHaveBeenLastCalledWith(-14, expect.anything());
			expect(input.value).toBe(formatter.format(-14));
			expect(submitted()).toBe("-14");

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowUp}");
			await vi.waitFor(() =>
				expect(onValueChange).toHaveBeenLastCalledWith(-13, expect.anything()),
			);
		});

		it("commits an edited value whose unit label contains a period (pl-PL)", async () => {
			const format = { style: "unit", unit: "celsius" } as const;
			const formatter = new Intl.NumberFormat("pl-PL", format);
			const onValueCommitted = vi.fn();
			const { input } = await setup({
				locale: "pl-PL",
				format,
				defaultValue: 21.5,
				onValueCommitted,
			});
			await userEvent.click(input);

			// Replaces the fraction digit in `21,5 st. C`.
			select(input, "5");
			await userEvent.keyboard("7");
			await tabAway();

			expect(onValueCommitted).toHaveBeenLastCalledWith(21.7, expect.anything());
			expect(input.value).toBe(formatter.format(21.7));
		});

		it.each([
			{ name: "locale tag (bn-BD)", locale: "bn-BD-u-nu-beng", format: undefined },
			{ name: "numberingSystem option", locale: "en-US", format: { numberingSystem: "deva" } },
		])("takes typed digits of the numbering system ($name)", async ({ locale, format }) => {
			const formatter = new Intl.NumberFormat(locale, format);
			const onValueCommitted = vi.fn();
			const { input } = await setup({ locale, format, defaultValue: 12, onValueCommitted });
			await userEvent.click(input);
			expect(input.value).toBe(formatter.format(12));

			input.select();
			await userEvent.keyboard(formatter.format(345));
			await tabAway();

			expect(onValueCommitted).toHaveBeenLastCalledWith(345, expect.anything());
			expect(input.value).toBe(formatter.format(345));
		});

		it("takes a typed negative exponent when negatives aren't allowed", async () => {
			const format = { notation: "scientific" } as const;
			const formatter = new Intl.NumberFormat("en-US", format);
			const onValueCommitted = vi.fn();
			const { input } = await setup({
				locale: "en-US",
				format,
				min: 0,
				defaultValue: 1500,
				onValueCommitted,
			});
			await userEvent.click(input);
			expect(input.value).toBe(formatter.format(1500));

			// Replaces the exponent of `1.5E3`.
			input.setSelectionRange(input.value.length - 1, input.value.length);
			await userEvent.keyboard("-3");
			await tabAway();

			expect(onValueCommitted).toHaveBeenLastCalledWith(0.0015, expect.anything());
			expect(input.value).toBe(formatter.format(0.0015));
		});
	});

	describe("keys a format takes", () => {
		it.each([
			{
				name: "accounting with negatives",
				sign: "accounting",
				min: -10,
				outside: false,
				takes: true,
			},
			{
				name: "accounting with an out-of-range entry",
				sign: "accounting",
				min: 0,
				outside: true,
				takes: true,
			},
			{
				name: "accounting without negatives",
				sign: "accounting",
				min: 0,
				outside: false,
				takes: false,
			},
			{ name: "standard currency sign", sign: "standard", min: -10, outside: false, takes: false },
		])(
			"takes parentheses only for an accounting format that takes negatives ($name)",
			async (row) => {
				const { input } = await setup({
					min: row.min,
					allowOutOfRange: row.outside,
					format: { style: "currency", currency: "USD", currencySign: row.sign },
				});
				input.focus();

				// Dispatched: the returned flag says whether the field prevented the key.
				expect(dispatch(input, "keydown", { key: "(", cancelable: true })).toBe(row.takes);
				expect(dispatch(input, "keydown", { key: ")", cancelable: true })).toBe(row.takes);
			},
		);

		it.each([
			{ name: "minus", key: "-" },
			{ name: "plus", key: "+" },
		])("takes a $name sign that replaces the selected minus sign", async ({ key }) => {
			const { input } = await setup({ defaultValue: -5 });
			input.focus();
			input.setSelectionRange(0, 1);

			// Dispatched: the returned flag says whether the field prevented the key.
			expect(dispatch(input, "keydown", { key, cancelable: true })).toBe(true);
		});
	});

	describe("a space-grouped paste", () => {
		it.each([
			{ locale: "de-DE", text: "1 234,56" },
			{ locale: "fr-FR", text: "1 234,56" },
			{ locale: "en-US", text: new Intl.NumberFormat("fr-FR").format(1234.56) },
		])("submits the paste $text in $locale", async ({ locale, text }) => {
			const { input, submitted } = await setup({ locale, defaultValue: 5 });
			await userEvent.click(input);
			input.select();

			pasteText(input, text);

			expect(input.value).toBe(text);
			await vi.waitFor(() => expect(submitted()).toBe("1234.56"));
			await tabAway();
			expect(input.value).toBe(new Intl.NumberFormat(locale).format(1234.56));
		});
	});

	describe("a step from a value with floating-point noise", () => {
		it("cleans the noise a step leaves on a much smaller value", async () => {
			const onValueChange = vi.fn();
			const { screen } = await setup({ full: true, defaultValue: 10.1, step: 10, onValueChange });

			await userEvent.click(screen.getByRole("button", { name: "Decrease" }));

			// 10.1 - 10 === 0.09999999999999964 in binary floating point.
			await vi.waitFor(() =>
				expect(onValueChange).toHaveBeenLastCalledWith(0.1, expect.anything()),
			);
		});

		it("advances on consecutive steps on a grid based at a distant `min`", async () => {
			const onValueChange = vi.fn();
			const { screen, submitted } = await setup({
				full: true,
				defaultValue: 0,
				min: -10_000_000,
				step: 0.01,
				snapOnStep: true,
				onValueChange,
			});
			const increase = screen.getByRole("button", { name: "Increase" });

			await userEvent.click(increase);
			await userEvent.click(increase);

			await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(2));
			expect(onValueChange.mock.calls.map((call) => call[0])).toEqual([0.01, 0.02]);
			expect(submitted()).toBe("0.02");
		});

		it("increments a price calculated by subtraction from its displayed cent", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const start = 19.99 - 19.95;
			const { input, submitted } = await setup({
				name: "price",
				defaultValue: start,
				step: 0.01,
				snapOnStep: true,
				onValueChange,
				onValueCommitted,
			});
			expect(input.value).toBe(new Intl.NumberFormat().format(0.04));
			expect(submitted()).toBe(String(start));

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowUp}");

			await vi.waitFor(() =>
				expect(onValueChange).toHaveBeenLastCalledWith(0.05, expect.anything()),
			);
			expect(onValueCommitted).toHaveBeenLastCalledWith(0.05, expect.anything());
			expect(submitted()).toBe("0.05");
		});
	});
});
