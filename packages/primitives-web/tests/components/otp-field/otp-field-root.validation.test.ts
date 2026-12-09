// OTPField.Root's validation type and custom normalization of typed and pasted text: the
// characters each type accepts, the order normalization and validation run in, and the value the
// slots and the hidden input show.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import OTPFieldDemo from "./fixtures/otp-field-demo.svelte";

/** Renders the demo and returns its slots, and what they and the hidden input show. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(OTPFieldDemo, props);
	const slots = screen.getByRole("textbox");
	const values = () => (slots.elements() as HTMLInputElement[]).map((input) => input.value);
	return { screen, slots, values, joined: () => values().join("") };
}

function hiddenInput(name = "otp") {
	return document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
}

/**
 * Gives a slot text as an input event reports it. A real key can't type more than the first slot's
 * `maxlength` or into a slot the user can't edit, and fill refuses a disabled or read-only input.
 */
function enter(slot: Locator, text: string) {
	(slot.element() as HTMLInputElement).value = text;
	dispatch(slot, "input");
}

describe("OTPField.Root", () => {
	describe("prop: validationType", () => {
		describe("built-in filtering", () => {
			it("supports alphabetic values when set to `alpha`", async () => {
				const { values } = await setup({ defaultValue: "1a2b3Cd4", validationType: "alpha" });

				await expect.poll(values).toEqual(["a", "b", "C", "d", "", ""]);
			});

			it("supports typing alphabetic values when set to `alpha`", async () => {
				const { slots, joined } = await setup({ validationType: "alpha" });

				await userEvent.fill(slots.first(), "1a2b3C");

				await expect.poll(joined).toBe("abC");
			});

			it("supports alphanumeric values when set to `alphanumeric`", async () => {
				const { slots, joined } = await setup({ validationType: "alphanumeric" });

				// Seven characters: more than the first slot's `maxlength` lets a key type.
				enter(slots.first(), "A1-B2c3");

				await expect.poll(joined).toBe("A1B2c3");
			});

			it("applies single-character validation to each visible slot", async () => {
				const { slots } = await setup({ validationType: "alphanumeric" });

				await expect.element(slots.first()).toHaveAttribute("pattern", "[a-zA-Z0-9]{1}");
			});
		});

		describe("hidden validation input", () => {
			it("omits the hidden validation pattern when set to `none`", async () => {
				await setup({ name: "otp", validationType: "none" });

				expect(hiddenInput()).not.toBeNull();
				await expect.element(hiddenInput()).not.toHaveAttribute("pattern");
			});

			it("allows a custom inputMode when validation is set to `none`", async () => {
				const { slots } = await setup({
					name: "otp",
					validationType: "none",
					inputMode: "numeric",
				});

				await expect.element(slots.first()).toHaveAttribute("inputmode", "numeric");
				await expect.element(hiddenInput()).toHaveAttribute("inputmode", "numeric");
			});

			it("allows overriding the built-in inputMode when needed", async () => {
				const { slots } = await setup({
					name: "otp",
					validationType: "numeric",
					inputMode: "text",
				});

				await expect.element(slots.first()).toHaveAttribute("inputmode", "text");
				await expect.element(hiddenInput()).toHaveAttribute("inputmode", "text");
			});
		});
	});

	describe("prop: normalizeValue", () => {
		it("supports custom normalization when `validationType` is `none`", async () => {
			const { slots, joined } = await setup({
				validationType: "none",
				normalizeValue: (value: string) => value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(),
			});

			// Eight characters: more than the first slot's `maxlength` lets a key type.
			enter(slots.first(), "ab-12 cd");

			await expect.poll(joined).toBe("AB12CD");
		});

		it("composes with built-in validation and advances focus", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				const { slots, joined } = await setup({
					validationType: "alphanumeric",
					normalizeValue: (value: string) => value.toUpperCase(),
				});

				await userEvent.fill(slots.first(), "a!");

				await expect.poll(joined).toBe("A");
				await expect.element(slots.nth(1)).toHaveFocus();
				expect(warnSpy).not.toHaveBeenCalled();
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("composes built-in validation and custom normalization for pasted values", async () => {
			const { slots, joined } = await setup({
				validationType: "alphanumeric",
				normalizeValue: (value: string) => value.toUpperCase(),
			});

			pasteText(slots.first(), "ab-12 cd!");

			await expect.poll(joined).toBe("AB12CD");
		});

		it("composes built-in validation and custom normalization from a non-first slot", async () => {
			const { slots, joined } = await setup({
				defaultValue: "12",
				validationType: "alphanumeric",
				normalizeValue: (value: string) => value.toUpperCase(),
			});

			await userEvent.click(slots.nth(2));
			await userEvent.fill(slots.nth(2), "a!");

			await expect.poll(joined).toBe("12A");
			await expect.element(slots.nth(3)).toHaveFocus();
		});

		it("converts pasted digits the numeric validation rejects before it filters them", async () => {
			const onValueInvalid = vi.fn();
			const { slots, joined } = await setup({
				onValueInvalid,
				normalizeValue: (value: string) =>
					value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
						String((digit.codePointAt(0) ?? 0) & 0xf),
					),
			});

			pasteText(slots.first(), "١٢٣٤٥٦");

			await expect.poll(joined).toBe("123456");
			expect(onValueInvalid).not.toHaveBeenCalled();
		});

		it("uppercases a typed dotless i into a letter the alphanumeric validation accepts", async () => {
			const { slots, joined } = await setup({
				validationType: "alphanumeric",
				normalizeValue: (value: string) => value.toUpperCase(),
			});

			await userEvent.fill(slots.first(), "ı");

			await expect.poll(joined).toBe("I");
			await expect.element(slots.nth(1)).toHaveFocus();
		});
	});
});
