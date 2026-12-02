// OTPField.Root as a user meets it: the value its slots show, the validation type and
// normalization applied to typed and pasted text, what it reports to onValueChange and
// onValueInvalid, its disabled, read-only and mask props, its ARIA wiring, and its warnings.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import OTPFieldDemo, { type SlotSpec } from "./fixtures/otp-field-demo.svelte";

const OTP_LENGTH = 6;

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

function slotSpecs(count: number, props: Record<string, unknown>[] = []): SlotSpec[] {
	return Array.from({ length: count }, (_, index) => ({ props: props[index] }));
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
	describe("value", () => {
		it("splits the default value across inputs", async () => {
			const { values } = await setup({ defaultValue: "12a34b56" });

			await expect.poll(values).toEqual(["1", "2", "3", "4", "5", "6"]);
		});

		it("clamps an overlong default value to the rendered slot count", async () => {
			const { slots, values } = await setup({ defaultValue: "12a34b56c7", name: "otp" });

			await expect.poll(values).toEqual(["1", "2", "3", "4", "5", "6"]);
			await expect.element(slots.first()).toHaveAttribute("maxlength", "6");
			for (const input of slots.all().slice(1)) {
				await expect.element(input).not.toHaveAttribute("maxlength");
			}
			await expect.element(hiddenInput()).toHaveValue("123456");
		});

		it("assigns slot indexes from render order when omitted", async () => {
			const { values } = await setup({ length: 3, defaultValue: "123" });

			await expect.poll(values).toEqual(["1", "2", "3"]);
		});

		it("supports grouped layouts without affecting slot counting", async () => {
			const { screen, values } = await setup({ groups: true, defaultValue: "123456" });

			const root = screen.getByRole("group");

			await expect.element(root).toContainElement(screen.getByTestId("first-group").element());
			await expect.element(root).toContainElement(screen.getByTestId("second-group").element());
			await expect.element(screen.getByText("-")).toBeVisible();
			await expect.poll(values).toEqual(["1", "2", "3", "4", "5", "6"]);
		});
	});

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
	});

	describe("prop: onValueChange", () => {
		it("fires `input-change` when typing", async () => {
			const onValueChange = vi.fn();
			const { slots } = await setup({ onValueChange });

			await userEvent.fill(slots.first(), "1");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe("1");
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it("fires `input-clear` when clearing a slot by input", async () => {
			const onValueChange = vi.fn();
			const { slots } = await setup({ defaultValue: "1", onValueChange });

			// Text emptied with no key, which the keys' own handling would report as `keyboard`.
			enter(slots.first(), "");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe("");
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputClear);
		});
	});

	describe("prop: onValueInvalid", () => {
		it("fires when typing is normalized before the OTP value updates", async () => {
			const onValueInvalid = vi.fn();
			const { slots, joined } = await setup({ onValueInvalid });

			await userEvent.fill(slots.first(), "1a");

			await expect.poll(joined).toBe("1");
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("1a");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it("fires when custom normalization removes characters", async () => {
			const onValueInvalid = vi.fn();
			const { slots, joined } = await setup({
				validationType: "none",
				inputMode: "numeric",
				normalizeValue: (value: string) => value.replace(/[^0-3]/g, ""),
				onValueInvalid,
			});

			await userEvent.fill(slots.first(), "1209");

			await expect.poll(joined).toBe("120");
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("1209");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it("fires when custom normalization removes characters after built-in validation", async () => {
			const onValueInvalid = vi.fn();
			const { slots, joined } = await setup({
				validationType: "numeric",
				normalizeValue: (value: string) => value.replace(/[^0-3]/g, ""),
				onValueInvalid,
			});

			await userEvent.fill(slots.first(), "1209");

			await expect.poll(joined).toBe("120");
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("1209");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it("fires when built-in validation removes characters before custom normalization expands the value", async () => {
			const onValueInvalid = vi.fn();
			const { slots, joined } = await setup({
				validationType: "numeric",
				normalizeValue: (value: string) => (value === "1" ? "12" : value),
				onValueInvalid,
			});

			await userEvent.fill(slots.first(), "1a");

			await expect.poll(joined).toBe("12");
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("1a");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it("fires when custom normalization removes all characters after built-in validation", async () => {
			const onValueInvalid = vi.fn();
			const { slots, joined } = await setup({
				validationType: "numeric",
				normalizeValue: () => "",
				onValueInvalid,
			});

			await userEvent.fill(slots.first(), "1");

			await expect.poll(joined).toBe("");
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("1");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it("fires `input-paste` when pasted text is normalized before the OTP value updates", async () => {
			const onValueInvalid = vi.fn();
			const { slots, joined } = await setup({ onValueInvalid });

			pasteText(slots.first(), "12a34");

			await expect.poll(joined).toBe("1234");
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("12a34");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
		});

		it("fires `input-paste` when custom normalization removes characters after built-in validation", async () => {
			const onValueInvalid = vi.fn();
			const { slots, joined } = await setup({
				validationType: "numeric",
				normalizeValue: (value: string) => value.replace(/[^0-3]/g, ""),
				onValueInvalid,
			});

			pasteText(slots.first(), "1209");

			await expect.poll(joined).toBe("120");
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("1209");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
		});
	});

	describe("accessibility", () => {
		it("forwards root `aria-describedby` to the group", async () => {
			const { screen } = await setup({ "aria-describedby": "description-id" });

			await expect
				.element(screen.getByRole("group"))
				.toHaveAttribute("aria-describedby", "description-id");
		});

		it("forwards root `aria-labelledby` to the group only", async () => {
			const { screen, slots } = await setup({
				spanLabel: "Verification code",
				"aria-labelledby": "label-id",
			});

			await expect
				.element(screen.getByRole("group", { name: "Verification code" }))
				.toHaveAttribute("aria-labelledby", "label-id");
			for (const input of slots.all()) {
				await expect.element(input).not.toHaveAttribute("aria-labelledby", "label-id");
			}
		});

		describe("prop: autoComplete", () => {
			it("applies the default autocomplete to the first slot only", async () => {
				const { slots } = await setup();

				await expect.element(slots.first()).toHaveAttribute("autocomplete", "one-time-code");
				await expect.element(slots.nth(1)).toHaveAttribute("autocomplete", "off");
			});

			it("allows overriding the autocomplete attribute", async () => {
				const { slots } = await setup({ autoComplete: "off", name: "otp" });

				await expect.element(slots.first()).toHaveAttribute("autocomplete", "off");
				await expect.element(hiddenInput()).toHaveAttribute("autocomplete", "off");
			});
		});
	});

	describe("prop: disabled", () => {
		it("disables every slot and prevents value changes", async () => {
			const onValueChange = vi.fn();
			const { screen, slots, joined } = await setup({ disabled: true, onValueChange });

			await expect.element(slots.first()).toBeDisabled();
			await expect.element(screen.getByRole("group")).toHaveAttribute("data-disabled", "");

			// A disabled input takes no real input.
			enter(slots.first(), "1");

			await expect.poll(joined).toBe("");
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	describe("prop: readOnly", () => {
		it("marks every slot as readonly and prevents value changes", async () => {
			const onValueChange = vi.fn();
			const { screen, slots, joined } = await setup({ readOnly: true, onValueChange });

			await expect.element(slots.first()).toHaveAttribute("readonly");
			await expect.element(screen.getByRole("group")).toHaveAttribute("data-readonly", "");

			// A read-only input takes no real input.
			enter(slots.first(), "1");

			await expect.poll(joined).toBe("");
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("tracks focus state when a readonly slot receives focus", async () => {
			const { screen, slots } = await setup({ readOnly: true });

			await userEvent.click(slots.first());

			await expect.element(screen.getByRole("group")).toHaveAttribute("data-focused", "");
		});
	});

	describe("prop: mask", () => {
		it("renders password slot inputs when enabled", async () => {
			await setup({ defaultValue: "123", mask: true });

			expect(document.querySelectorAll('input[type="password"]')).toHaveLength(6);
		});

		it("allows overriding the input type on individual slots", async () => {
			const { screen } = await setup({
				length: 1,
				mask: true,
				slots: slotSpecs(1, [{ type: "tel" }]),
			});

			await expect.element(screen.getByRole("textbox")).toHaveAttribute("type", "tel");
		});
	});

	describe("typing and pasting", () => {
		it("fills consecutive slots when typing multiple characters into the first input", async () => {
			const { slots, joined } = await setup();

			await userEvent.fill(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
		});

		it("replaces consecutive slots when typing multiple characters into a later input", async () => {
			const { slots, joined } = await setup({ defaultValue: "123456" });

			await userEvent.fill(slots.nth(2), "99");

			await expect.poll(joined).toBe("129956");
		});

		it("fills consecutive slots when pasting a code", async () => {
			const onValueChange = vi.fn();
			const { slots, joined } = await setup({ onValueChange });

			pasteText(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe("123456");
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
		});
	});

	describe("keys", () => {
		it("removes a character and moves focus to the previous slot with backspace", async () => {
			const onValueChange = vi.fn();
			const { slots, joined } = await setup({ defaultValue: "1234", onValueChange });

			await userEvent.click(slots.nth(1));
			await userEvent.keyboard("{Backspace}");

			await expect.poll(joined).toBe("134");
			await expect.poll(() => document.activeElement).toBe(slots.first().element());
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe("134");
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.keyboard);
		});

		it("does not fire `onValueChange` for Delete on an empty slot", async () => {
			const onValueChange = vi.fn();
			const { slots, joined } = await setup({ defaultValue: "1", onValueChange });

			await userEvent.click(slots.nth(1));
			await userEvent.keyboard("{Delete}");

			await expect.poll(joined).toBe("1");
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("does not fire `onValueChange` for Backspace on an already-empty first slot", async () => {
			const onValueChange = vi.fn();
			const { slots, joined } = await setup({ onValueChange });

			await userEvent.click(slots.first());
			await userEvent.keyboard("{Backspace}");

			await expect.poll(joined).toBe("");
			await expect.poll(() => document.activeElement).toBe(slots.first().element());
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	describe("state", () => {
		it("updates standalone filled and focused state on the root", async () => {
			const { screen, slots } = await setup({ "data-testid": "root" });

			const root = screen.getByTestId("root");

			await expect.element(root).not.toHaveAttribute("data-filled");
			await expect.element(root).not.toHaveAttribute("data-focused");

			await userEvent.click(slots.first());

			await expect.element(root).toHaveAttribute("data-focused", "");

			await userEvent.keyboard("1");

			await expect.element(root).toHaveAttribute("data-filled", "");

			await tabAway();

			await expect.element(root).not.toHaveAttribute("data-focused");
		});

		it("sets `data-complete` when all slots are filled", async () => {
			const { screen } = await setup({ "data-testid": "root", defaultValue: "123456" });

			await expect.element(screen.getByTestId("root")).toHaveAttribute("data-complete", "");
		});

		it("renders a fallback hidden input id when name is not provided", async () => {
			await setup({ id: "verification-code" });

			expect(document.querySelector("#verification-code-hidden-input")).not.toBeNull();
		});
	});

	describe("warnings", () => {
		it("warns when length does not match the rendered input count", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await setup({ length: OTP_LENGTH, slots: slotSpecs(5) });

				expect(warnSpy.mock.calls.length).toBe(1);
				expect(warnSpy.mock.calls[0]?.[0]).toContain(
					"Sohedra: <OTPField.Root> `length` must match the number of rendered <OTPField.Input /> parts.",
				);
				expect(warnSpy.mock.calls[0]?.[0]).toContain(
					"Received `length={6}` but rendered 5 inputs.",
				);
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("warns with singular input wording when one input is rendered", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await setup({ length: 2, slots: slotSpecs(1) });

				expect(warnSpy).toHaveBeenCalledTimes(1);
				expect(warnSpy.mock.calls[0]?.[0]).toContain("Received `length={2}` but rendered 1 input.");
			} finally {
				warnSpy.mockRestore();
			}
		});

		it.each([0, -1, 3.7, Number.NaN, Number.POSITIVE_INFINITY])(
			"warns when length is not a positive integer (%s)",
			async (invalidLength) => {
				const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

				try {
					await render(OTPFieldDemo, { length: invalidLength, slots: [] });

					expect(warnSpy).toHaveBeenCalledTimes(1);
					expect(warnSpy.mock.calls[0]?.[0]).toContain(
						`Sohedra: <OTPField.Root> \`length\` must be a positive integer. Received \`length={${String(invalidLength)}}\`.`,
					);
				} finally {
					warnSpy.mockRestore();
				}
			},
		);
	});
});
