// NumberField.Input's keys: the arrows, Home and End step the value from the right number, the
// characters it lets through or blocks as they are typed, and the numerals of other scripts.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

/** Renders the demo and focuses its input. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, props);
	const input = screen.getByRole("textbox");
	await userEvent.click(input);
	return { screen, input, element: input.element() as HTMLInputElement };
}

/** Selects the input's text, so a paste replaces it. */
function selectAll(input: Locator) {
	(input.element() as HTMLInputElement).select();
}

describe("NumberField.Input", () => {
	it("blocks a non-numeric character typed on the keyboard", async () => {
		const { input } = await setup();
		await userEvent.keyboard("a");
		await expect.element(input).toHaveValue("");
	});

	describe("stepping keys", () => {
		it("increments on ArrowUp", async () => {
			const { input } = await setup({ defaultValue: 0 });
			await userEvent.keyboard("{ArrowUp}");
			await expect.element(input).toHaveValue("1");
		});

		it("decrements on ArrowDown", async () => {
			const { input } = await setup({ defaultValue: 0 });
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(input).toHaveValue("-1");
		});

		it("sets the value to min on Home", async () => {
			const { input } = await setup({ min: -10, max: 10 });
			await userEvent.keyboard("{Home}");
			await expect.element(input).toHaveValue("-10");
		});

		it("sets the value to max on End", async () => {
			const { input } = await setup({ min: -10, max: 10 });
			await userEvent.keyboard("{End}");
			await expect.element(input).toHaveValue("10");
		});

		it("uses smallStep and snapOnStep for the arrows while Alt is held", async () => {
			const { input } = await setup({ defaultValue: 0.15, smallStep: 0.1, snapOnStep: true });
			await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
			await expect.element(input).toHaveValue(new Intl.NumberFormat().format(0.3));
			await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
			await expect.element(input).toHaveValue(new Intl.NumberFormat().format(0.2));
		});

		it("advances by a smallStep finer than 3 fraction digits", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: 0, smallStep: 0.0001, onValueChange });

			await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");

			expect(onValueChange.mock.lastCall?.[0]).toBe(0.0001);
			await expect.element(input).toHaveValue("0");
		});

		it("increments from the number, not from its rounded text", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 1.23456, onValueChange });
			await expect.element(input).toHaveValue((1.23456).toLocaleString());

			// The text shows the rounded `1.235`; stepping must advance the full-precision number
			// (as the buttons do), not the parsed text.
			await userEvent.keyboard("{ArrowUp}");

			expect(onValueChange.mock.lastCall?.[0]).toBe(2.23456);
		});

		it("decrements from the number, not from its rounded text", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 1.23456, onValueChange });
			await expect.element(input).toHaveValue((1.23456).toLocaleString());

			// ArrowDown must step from the full-precision number (0.23456), not the rounded text
			// (which would give 0.235).
			await userEvent.keyboard("{ArrowDown}");

			expect(onValueChange.mock.lastCall?.[0]).toBe(0.23456);
		});

		it("increments from the number after a blur and a focus without edits", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });

			await userEvent.keyboard("1.23456");
			await tabAway();
			await expect.element(input).toHaveValue((1.23456).toLocaleString());

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowUp}");

			expect(onValueChange.mock.lastCall?.[0]).toBe(2.23456);
		});

		it("steps from the typed text while the controlled value lags behind it", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: 0, valueFixed: true, onValueChange });

			// The parent never takes the change back into `value`, so the number stays 0 while the
			// text holds something else.
			await userEvent.fill(input, "1.5");
			expect(onValueChange.mock.lastCall?.[0]).toBe(1.5);

			// ArrowUp must step from the text (1.5 -> 2.5), not the stale number (0 -> 1).
			await userEvent.keyboard("{ArrowUp}");
			expect(onValueChange.mock.lastCall?.[0]).toBe(2.5);
		});

		it("commits no stale value when a step after an outside change is canceled", async () => {
			const onValueCommitted = vi.fn();
			let cancelNextChange = false;

			const { screen } = await setup({
				value: 0,
				onValueChange: (_value: number | null, details: { cancel(): void }) => {
					if (cancelNextChange) {
						details.cancel();
					}
				},
				onValueCommitted,
				external: 10,
			});

			// A committed keyboard step first (1).
			await userEvent.keyboard("{ArrowUp}");
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(1);

			// The controlled value changes to 10 from outside.
			await userEvent.click(screen.getByRole("button", { name: "external" }));
			await userEvent.click(screen.getByRole("textbox"));

			// Canceling the next step must not commit the earlier value (1).
			cancelNextChange = true;
			await userEvent.keyboard("{ArrowUp}");

			expect(onValueCommitted.mock.calls.length).toBe(1);
		});

		it("still steps from the typed text after a key that changes nothing", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: 0, valueFixed: true, onValueChange });

			// Text the parent never takes back into `value` (still 0).
			await userEvent.fill(input, "1.5");

			// A navigation key changes nothing, and the text stays the one to step from.
			await userEvent.keyboard("{ArrowLeft}");

			await userEvent.keyboard("{ArrowUp}");
			expect(onValueChange.mock.lastCall?.[0]).toBe(2.5);
		});

		it("lets a button step from the typed text after a key that changes nothing", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: 0, valueFixed: true, onValueChange });

			await userEvent.fill(input, "1.5");
			await userEvent.keyboard("{ArrowLeft}");

			// The button commits the typed text before stepping, so it steps from 1.5, not 0.
			await userEvent.click(screen.getByRole("button", { name: "Increase" }));
			expect(onValueChange.mock.lastCall?.[0]).toBe(2.5);
		});

		it("commits the typed text on blur after a cursor key, when the value doesn't follow it", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: 0, valueFixed: true, onValueChange });

			// The parent never takes the change, so the number stays 0 while the text holds 5.
			await userEvent.fill(input, "5");
			expect(onValueChange.mock.lastCall?.[0]).toBe(5);

			// A cursor key keeps the text in charge, so blur commits it (5) rather than going back to
			// the stale number (0).
			await userEvent.keyboard("{ArrowLeft}");
			onValueChange.mockClear();
			await tabAway();
			expect(onValueChange.mock.lastCall?.[0]).toBe(5);
		});

		it("doesn't step when the keydown's default is prevented", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({
				defaultValue: 5,
				onValueChange,
				inputProps: { onkeydown: (event: KeyboardEvent) => event.preventDefault() },
			});

			await userEvent.keyboard("{ArrowUp}");

			await expect.element(input).toHaveValue("5");
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	// Which characters pass: the case is whether each key's default is kept, which no real key
	// press reports, so the keys are dispatched.
	describe("characters it lets through", () => {
		it("lets Unicode plus and minus, permille and fullwidth digits through in a percent format", async () => {
			const { input } = await setup({ format: { style: "percent" } });

			expect(dispatch(input, "keydown", { key: "−" })).toBe(true); // MINUS SIGN U+2212
			expect(dispatch(input, "keydown", { key: "＋" })).toBe(true); // FULLWIDTH PLUS SIGN U+FF0B
			expect(dispatch(input, "keydown", { key: "‰" })).toBe(true);
			expect(dispatch(input, "keydown", { key: "１" })).toBe(true);
		});

		it("blocks percent and permille signs outside a percent format", async () => {
			const { input } = await setup();

			expect(dispatch(input, "keydown", { key: "%" })).toBe(false);
			expect(dispatch(input, "keydown", { key: "‰" })).toBe(false);
		});

		it("lets the decimal separator through once and group separators again (de-DE)", async () => {
			const { input } = await setup({ locale: "de-DE" });

			// de-DE: decimal is ',' and group is '.'. The first comma passes.
			expect(dispatch(input, "keydown", { key: "," })).toBe(true);
			await userEvent.fill(input, "1,");
			await expect.element(input).toHaveValue("1,");

			// A second comma is blocked
			expect(dispatch(input, "keydown", { key: "," })).toBe(false);

			// The group separator passes again and again
			expect(dispatch(input, "keydown", { key: "." })).toBe(true);
			await userEvent.fill(input, "1.,");
			expect(dispatch(input, "keydown", { key: "." })).toBe(true);
		});

		it("lets a space through in a locale that groups with a space-like character (pl-PL)", async () => {
			const { input } = await setup({ locale: "pl-PL" });

			// pl-PL groups with a space-like character; a plain space from the keyboard passes
			expect(dispatch(input, "keydown", { key: " " })).toBe(true);

			await userEvent.fill(input, "1 234");
			await expect.element(input).toHaveValue("1 234");
		});

		it("keeps the default of navigation and editing keys", async () => {
			const { input } = await setup();
			await userEvent.fill(input, "123");

			const navigateKeys = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter"];
			for (const key of navigateKeys) {
				expect(dispatch(input, "keydown", { key })).toBe(true);
			}
		});

		it("keeps the caret movement of Home and End without min or max", async () => {
			const { input } = await setup({ defaultValue: 5 });

			for (const key of ["Home", "End"]) {
				expect(dispatch(input, "keydown", { key })).toBe(true);
			}
			await expect.element(input).toHaveValue("5");
		});

		it("keeps the default of non-printing keys it doesn't handle", async () => {
			const { input } = await setup({ defaultValue: 5 });

			for (const key of ["PageUp", "PageDown", "Insert", "F5"]) {
				expect(dispatch(input, "keydown", { key })).toBe(true);
			}
		});

		describe("a single sign character", () => {
			async function setupSigned() {
				const { input, element } = await setup({ min: -10, max: 10, defaultValue: -5 });
				await expect.element(input).toHaveValue("-5");
				return { element, pressMinus: () => dispatch(input, "keydown", { key: "-" }) };
			}

			it("blocks a second minus sign while the first isn't selected", async () => {
				const { element, pressMinus } = await setupSigned();
				element.setSelectionRange(2, 2);
				expect(pressMinus()).toBe(false);
			});

			it("lets a minus sign through that replaces the selected sign", async () => {
				const { element, pressMinus } = await setupSigned();
				element.setSelectionRange(0, 1);
				expect(pressMinus()).toBe(true);
			});

			it("lets a minus sign through while the whole value is selected", async () => {
				const { element, pressMinus } = await setupSigned();
				element.setSelectionRange(0, element.value.length);
				expect(pressMinus()).toBe(true);
			});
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

			selectAll(input);
			pasteText(input, text);

			await expect.element(input).toHaveValue(text);
			expect(onValueChange.mock.lastCall?.[0]).toBe(value);
			expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.inputPaste);
		});

		it("refuses pasted characters that aren't part of a number", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 12, onValueChange });

			selectAll(input);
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
});
