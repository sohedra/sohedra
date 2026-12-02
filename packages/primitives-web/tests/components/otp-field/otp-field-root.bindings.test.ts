// What OTPField.Root reports to onValueComplete, and how it follows a value the app controls: one
// it takes late or never, and focus that waits for the value the change made. The cases with the
// app accepting a value later run on fake time; there the DOM is read with a plain `expect` after
// `settle()`, because a retrying `expect.element` would advance the fake clock.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { Component } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import { useFakeTime } from "../../kit/kit-time.js";
import OTPFieldControlled from "./fixtures/otp-field-controlled.svelte";
import OTPFieldDemo from "./fixtures/otp-field-demo.svelte";

const demo = OTPFieldDemo as Component<Record<string, unknown>>;
const controlled = OTPFieldControlled as Component<Record<string, unknown>>;

/** Renders `Fixture` and returns its slots and what they show. */
async function setup(
	Fixture: Component<Record<string, unknown>>,
	props: Record<string, unknown> = {},
) {
	const screen = await render(Fixture, props);
	const slots = screen.getByRole("textbox");
	const values = () => (slots.elements() as HTMLInputElement[]).map((input) => input.value);
	return { screen, slots, values, joined: () => values().join("") };
}

/** The app setting a value without the user: a click no input moves focus for. */
function apply(screen: Awaited<ReturnType<typeof setup>>["screen"]) {
	dispatch(screen.getByRole("button", { name: "Apply value" }), "click");
}

describe("OTPField.Root", () => {
	describe("prop: value", () => {
		it("updates the rendered value in controlled mode", async () => {
			const { screen, joined } = await setup(demo, { value: "123456" });

			await expect.poll(joined).toBe("123456");

			await screen.rerender({ value: "654321" });

			await expect.poll(joined).toBe("654321");
		});
	});

	describe("prop: onValueComplete", () => {
		it("fires when typing completes the OTP", async () => {
			const onValueComplete = vi.fn();
			const { slots } = await setup(demo, { onValueComplete });

			await userEvent.fill(slots.first(), "123456");

			expect(onValueComplete).toHaveBeenCalledTimes(1);
			expect(onValueComplete.mock.calls[0]?.[0]).toBe("123456");
			expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it("fires `input-paste` when pasting completes the OTP", async () => {
			const onValueComplete = vi.fn();
			const { slots } = await setup(demo, { onValueComplete });

			pasteText(slots.first(), "123456");

			expect(onValueComplete).toHaveBeenCalledTimes(1);
			expect(onValueComplete.mock.calls[0]?.[0]).toBe("123456");
			expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
		});

		it("fires `input-paste` when a complete paste replaces a complete OTP", async () => {
			const onValueComplete = vi.fn();
			const { slots } = await setup(demo, { onValueComplete });

			const firstInput = slots.first();
			pasteText(firstInput, "123456");
			pasteText(firstInput, "654321");
			pasteText(firstInput, "654321");

			expect(onValueComplete).toHaveBeenCalledTimes(3);
			expect(onValueComplete.mock.calls[0]?.[0]).toBe("123456");
			expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
			expect(onValueComplete.mock.calls[1]?.[0]).toBe("654321");
			expect(onValueComplete.mock.calls[1]?.[1].reason).toBe(REASONS.inputPaste);
			expect(onValueComplete.mock.calls[2]?.[0]).toBe("654321");
			expect(onValueComplete.mock.calls[2]?.[1].reason).toBe(REASONS.inputPaste);
		});

		it("fires `input-paste` when pasting into a middle slot completes the OTP", async () => {
			const onValueComplete = vi.fn();
			const { slots } = await setup(demo, { defaultValue: "12", onValueComplete });

			await userEvent.click(slots.nth(2));
			pasteText(slots.nth(2), "3456");

			expect(onValueComplete).toHaveBeenCalledTimes(1);
			expect(onValueComplete.mock.calls[0]?.[0]).toBe("123456");
			expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
		});

		it("does not fire when a completion-making paste is canceled", async () => {
			const onValueComplete = vi.fn();
			const { slots } = await setup(demo, {
				onValueChange: (_: string, eventDetails: { cancel: () => void }) => {
					eventDetails.cancel();
				},
				onValueComplete,
			});

			pasteText(slots.first(), "123456");

			expect(onValueComplete).not.toHaveBeenCalled();
		});

		it("does not fire before the OTP becomes complete", async () => {
			const onValueComplete = vi.fn();
			const { slots } = await setup(demo, { onValueComplete });

			await userEvent.fill(slots.first(), "12345");

			expect(onValueComplete).not.toHaveBeenCalled();
		});

		it("does not fire again when a controlled value changes from one complete value to another", async () => {
			const onValueComplete = vi.fn();
			const { screen } = await setup(controlled, {
				onValueComplete,
				initial: "123456",
				apply: "654321",
			});

			apply(screen);

			expect(onValueComplete).not.toHaveBeenCalled();
		});

		describe("with a controlled value", () => {
			useFakeTime();

			it("does not fire later for a stale controlled completion attempt", async () => {
				const onValueComplete = vi.fn();
				const { screen, slots } = await setup(controlled, {
					onValueComplete,
					initial: "",
					apply: "654321",
				});

				await userEvent.fill(slots.first(), "123456");

				vi.runAllTimers();
				await settle();
				apply(screen);

				expect(onValueComplete).not.toHaveBeenCalled();
			});

			it("fires after an asynchronously accepted controlled completion", async () => {
				const onValueComplete = vi.fn();
				const { slots } = await setup(controlled, {
					onValueComplete,
					initial: "",
					acceptAfter: 10,
				});

				await userEvent.fill(slots.first(), "123456");

				vi.runAllTimers();
				await settle();

				expect(onValueComplete).toHaveBeenCalledTimes(1);
				expect(onValueComplete.mock.calls[0]?.[0]).toBe("123456");
				expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			});
		});
	});

	describe("focus after a controlled change", () => {
		useFakeTime();

		it("does not move focus later for a stale controlled change", async () => {
			const { screen, slots } = await setup(controlled, { initial: "", apply: "9" });

			await userEvent.click(slots.first());
			await userEvent.fill(slots.first(), "1");

			vi.runAllTimers();
			await settle();
			apply(screen);

			expect(document.activeElement).toBe(slots.first().element());
		});

		it("moves focus after an asynchronously accepted controlled change", async () => {
			const { slots } = await setup(controlled, { initial: "", acceptAfter: 10 });

			await userEvent.click(slots.first());
			await userEvent.fill(slots.first(), "1");

			vi.runAllTimers();
			await settle();

			expect(document.activeElement).toBe(slots.nth(1).element());
		});
	});
});
