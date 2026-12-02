// OTPField.Input: one slot's text entry (an IME composition committed on its end, also on Android;
// a paste, also one the clipboard won't give), and what its slots show of the field's labels, state
// and warnings. Keys are in otp-field-input.keyboard.test.ts, focus and selection in
// otp-field-input.focus.test.ts.
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import OTPFieldAlone from "./fixtures/otp-field-alone.svelte";
import OTPFieldDemo, { type SlotSpec } from "./fixtures/otp-field-demo.svelte";
import OTPFieldInField from "./fixtures/otp-field-in-field.svelte";

const OTP_LENGTH = 6;

/** Renders the demo and returns its slots and what they show. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(OTPFieldDemo, props);
	const slots = screen.getByRole("textbox");
	const values = () => (slots.elements() as HTMLInputElement[]).map((input) => input.value);
	return { screen, slots, values };
}

function slotSpecs(count: number, props: Record<string, unknown>[] = []): SlotSpec[] {
	return Array.from({ length: count }, (_, index) => ({ props: props[index] }));
}

/** Pastes with a clipboard that throws when its text is read. */
function pasteWithError(target: Locator, error: Error) {
	const pasteEvent = new Event("paste", { bubbles: true, cancelable: true });
	Object.defineProperty(pasteEvent, "clipboardData", {
		value: {
			getData() {
				throw error;
			},
		},
	});

	dispatch(target, pasteEvent);
}

/**
 * Sets an input's text as an IME hands it over: an input event a real key doesn't send, while a
 * composition is open.
 */
function compose(slot: Locator, text: string) {
	(slot.element() as HTMLInputElement).value = text;
	dispatch(slot, "input");
}

/** Ends a composition with the text it committed (the browser puts it in the input first). */
function endComposition(slot: Locator, text: string) {
	(slot.element() as HTMLInputElement).value = text;
	dispatch(slot, "compositionend");
}

describe("OTPField.Input", () => {
	it("renders one textbox per slot", async () => {
		const { slots } = await setup();

		expect(slots.elements()).toHaveLength(6);
	});

	it("throws a descriptive error when rendered outside <OTPField.Root>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(OTPFieldAlone)).rejects.toThrow(
				"Sohedra: OTPFieldRootContext is missing. OTPField parts must be placed within <OTPField.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("composition", () => {
		it("commits an IME composition once on compositionend instead of per intermediate change", async () => {
			const onValueChange = vi.fn();
			const { slots, values } = await setup({ validationType: "alphanumeric", onValueChange });

			const firstInput = slots.first();

			await userEvent.click(firstInput);

			dispatch(firstInput, "compositionstart");

			// Safari can surface in-progress IME text through `input` as an accumulating string.
			compose(firstInput, "d");
			compose(firstInput, "dd");
			compose(firstInput, "ddd");

			// No value commits while the composition is active; the text is only buffered for display.
			expect(onValueChange).not.toHaveBeenCalled();
			await expect.poll(values).toEqual(["ddd", "", "", "", "", ""]);

			endComposition(firstInput, "ddd");

			// The final composed value commits once across three slots, not six.
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange).toHaveBeenLastCalledWith("ddd", expect.anything());
			await expect.poll(values).toEqual(["d", "d", "d", "", "", ""]);
			await expect.poll(() => document.activeElement).toBe(slots.nth(3).element());
		});

		it("reports characters rejected from a committed IME composition", async () => {
			const onValueChange = vi.fn();
			const onValueInvalid = vi.fn();
			const { slots, values } = await setup({ onValueChange, onValueInvalid });

			const firstInput = slots.first();

			await userEvent.click(firstInput);

			dispatch(firstInput, "compositionstart");
			compose(firstInput, "1a");

			expect(onValueInvalid).not.toHaveBeenCalled();

			endComposition(firstInput, "1a");

			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("1a");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe("input-change");
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange).toHaveBeenLastCalledWith("1", expect.anything());
			await expect.poll(values).toEqual(["1", "", "", "", "", ""]);
			await expect.poll(() => document.activeElement).toBe(slots.nth(1).element());
		});

		it("ignores keyboard commands while a composition is buffered", async () => {
			const onValueChange = vi.fn();
			const { slots, values } = await setup({
				validationType: "alphanumeric",
				defaultValue: "12",
				onValueChange,
			});

			const thirdInput = slots.nth(2);

			await userEvent.click(thirdInput);

			dispatch(thirdInput, "compositionstart");
			compose(thirdInput, "a");

			// iOS Safari fires a real `Backspace` keydown while the IME is still composing, which acts
			// on the IME's text, not the input's: no key can be sent for it here.
			dispatch(thirdInput, "keydown", { key: "Backspace" });

			expect(onValueChange).not.toHaveBeenCalled();
			expect(document.activeElement).toBe(thirdInput.element());
			await expect.poll(values).toEqual(["1", "2", "a", "", "", ""]);

			// The IME deleted its own text, so the composition ends empty and nothing commits.
			endComposition(thirdInput, "");

			expect(onValueChange).not.toHaveBeenCalled();
			await expect.poll(values).toEqual(["1", "2", "", "", "", ""]);
		});

		it.each([{ prop: "disabled" as const }, { prop: "readOnly" as const }])(
			"does not commit a composition that ends after the field becomes $prop",
			async ({ prop }) => {
				const onValueChange = vi.fn();
				const { screen, slots, values } = await setup({
					validationType: "alphanumeric",
					onValueChange,
				});

				const firstInput = slots.first();

				await userEvent.click(firstInput);

				dispatch(firstInput, "compositionstart");
				compose(firstInput, "abc");

				await screen.rerender({ validationType: "alphanumeric", onValueChange, [prop]: true });

				endComposition(firstInput, "abc");

				expect(onValueChange).not.toHaveBeenCalled();
				await expect.poll(values).toEqual(["", "", "", "", "", ""]);
			},
		);

		it("commits each change during an IME composition on Android", async () => {
			// Some Android keyboards report all text as always composing.
			const android = vi.spyOn(userAgent.os, "android", "get").mockReturnValue(true);
			onTestFinished(() => android.mockRestore());
			const onValueChange = vi.fn();
			const { slots, values } = await setup({
				length: 3,
				validationType: "alphanumeric",
				onValueChange,
			});

			const firstInput = slots.first();

			await userEvent.click(firstInput);

			dispatch(firstInput, "compositionstart");
			compose(firstInput, "a");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange).toHaveBeenLastCalledWith("a", expect.anything());
			expect(document.activeElement).toBe(slots.nth(1).element());

			dispatch(firstInput, "compositionend");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			await expect.poll(values).toEqual(["a", "", ""]);
		});
	});

	describe("paste", () => {
		it("blocks paste from changing the value in readonly mode", async () => {
			const { slots, values } = await setup({ defaultValue: "1234", readOnly: true });

			await userEvent.click(slots.nth(1));

			pasteText(slots.nth(1), "99");

			await expect.poll(values).toEqual(["1", "2", "3", "4", "", ""]);
			expect(document.activeElement).toBe(slots.nth(1).element());
		});

		it("warns in development when clipboard text cannot be read during paste handling", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				const { slots, values } = await setup({ defaultValue: "12" });

				await userEvent.click(slots.nth(1));

				pasteWithError(slots.nth(1), new DOMException("Blocked", "SecurityError"));

				await expect.poll(values).toEqual(["1", "2", "", "", "", ""]);
				expect(warnSpy).toHaveBeenCalledTimes(1);
				expect(warnSpy.mock.calls[0]?.[0]).toContain(
					"Sohedra: <OTPField.Input> could not read clipboard text during paste handling.",
				);
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("ignores a paste event when clipboard text is unavailable", async () => {
			const { slots, values } = await setup({ defaultValue: "12" });

			expect(pasteText(slots.nth(1), null)).toBe(false);
			await expect.poll(values).toEqual(["1", "2", "", "", "", ""]);
		});
	});

	describe("state", () => {
		it("marks each input as complete when all slots are filled", async () => {
			const { slots } = await setup({ defaultValue: "123456" });

			for (const input of slots.all()) {
				await expect.element(input).toHaveAttribute("data-complete", "");
			}
		});

		it("adds disabled and readonly state attributes to each slot", async () => {
			const { screen, slots } = await setup({ disabled: true });

			for (const input of slots.all()) {
				await expect.element(input).toHaveAttribute("data-disabled", "");
			}

			await screen.rerender({ readOnly: true });

			for (const input of slots.all()) {
				await expect.element(input).toHaveAttribute("data-readonly", "");
			}
		});
	});

	describe("labels", () => {
		it("applies the Field label to every slot", async () => {
			const screen = await render(OTPFieldInField, {
				field: {},
				fieldLabel: "Verification code",
				description: "Enter the code.",
			});

			const label = screen.getByTestId("label").element();
			const description = screen.getByTestId("description").element();

			for (const input of screen.getByRole("textbox").all()) {
				await expect.element(input).toHaveAttribute("aria-labelledby", label.id);
				await expect.element(input).not.toHaveAttribute("aria-describedby", description.id);
			}
		});

		it("applies a native label to every slot", async () => {
			const { slots } = await setup({ nativeLabel: "Verification code", id: "verification-code" });

			for (const input of slots.all()) {
				await expect.element(input).toHaveAccessibleName("Verification code");
			}
		});

		it("keeps the shared label on the first slot even if an aria-label is provided", async () => {
			const { slots } = await setup({
				nativeLabel: "Verification code",
				id: "verification-code",
				slots: slotSpecs(OTP_LENGTH, [
					{ "aria-label": "Character 1 of 6" },
					{ "aria-label": "Character 2 of 6" },
				]),
			});

			await expect.element(slots.first()).toHaveAccessibleName("Verification code");
			await expect.element(slots.first()).not.toHaveAttribute("aria-label", "Character 1 of 6");
			await expect.element(slots.nth(1)).toHaveAttribute("aria-label", "Character 2 of 6");
		});

		it("warns when aria-label is provided on the first slot without an associated label", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await setup({ slots: slotSpecs(OTP_LENGTH, [{ "aria-label": "Character 1 of 6" }]) });

				expect(warnSpy).toHaveBeenCalledTimes(1);
				expect(warnSpy.mock.calls[0]?.[0]).toContain(
					"Sohedra: <OTPField.Input> ignores `aria-label` on the first input.",
				);
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("does not warn for a first-slot aria-label when a native label is associated", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await setup({
					nativeLabel: "Verification code",
					id: "verification-code",
					slots: slotSpecs(OTP_LENGTH, [{ "aria-label": "Character 1 of 6" }]),
				});

				expect(warnSpy).not.toHaveBeenCalled();
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("does not warn for a first-slot aria-label when Field.Label is associated", async () => {
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await render(OTPFieldInField, {
					field: {},
					fieldLabel: "Verification code",
					slots: slotSpecs(OTP_LENGTH, [{ "aria-label": "Character 1 of 6" }]),
				});

				expect(warnSpy).not.toHaveBeenCalled();
			} finally {
				warnSpy.mockRestore();
			}
		});
	});
});
