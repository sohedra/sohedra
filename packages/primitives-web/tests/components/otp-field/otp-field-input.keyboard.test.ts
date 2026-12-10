// The keys of an OTPField.Input: arrows, Home and End (also with Ctrl or Cmd, in a right-to-left
// field and in a read-only or disabled one), typing the character a slot holds, Backspace and Delete
// and their Ctrl or Cmd forms, and Tab out of the field.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import OTPFieldDemo from "./fixtures/otp-field-demo.svelte";

const modifierKeys = [
	["Ctrl", { ctrlKey: true }],
	["Cmd", { metaKey: true }],
] as const;

/** Renders the demo and returns its slots and what they show. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(OTPFieldDemo, props);
	const slots = screen.getByRole("textbox");
	const values = () => (slots.elements() as HTMLInputElement[]).map((input) => input.value);
	return { screen, slots, values };
}

describe("OTPField.Input", () => {
	describe("moving", () => {
		it("moves focus with arrow keys", async () => {
			const { slots } = await setup({ defaultValue: "12" });

			await userEvent.click(slots.nth(1));

			await userEvent.keyboard("{ArrowRight}");
			await expect.poll(() => document.activeElement).toBe(slots.nth(2).element());

			await userEvent.keyboard("{ArrowLeft}");
			await expect.poll(() => document.activeElement).toBe(slots.nth(1).element());
		});

		it("moves focus with arrow keys in RTL", async () => {
			const { slots } = await setup({ rtl: true, defaultValue: "12" });

			await userEvent.click(slots.nth(1));

			await userEvent.keyboard("{ArrowLeft}");
			await expect.poll(() => document.activeElement).toBe(slots.nth(2).element());

			await userEvent.keyboard("{ArrowRight}");
			await expect.poll(() => document.activeElement).toBe(slots.nth(1).element());
		});

		it("moves focus to the next slot when typing the same character into a filled slot", async () => {
			const { slots } = await setup({ defaultValue: "12" });

			await userEvent.click(slots.nth(1));

			await userEvent.keyboard("2");

			await expect.poll(() => document.activeElement).toBe(slots.nth(2).element());
		});

		it.each([
			["ArrowUp", 0],
			["ArrowDown", 4],
		] as const)("moves focus to the field boundary with %s", async (key, targetIndex) => {
			const { slots } = await setup({ defaultValue: "1234" });

			await userEvent.click(slots.nth(1));

			// Dispatched: the case reads whether the key's default was prevented.
			expect(dispatch(slots.nth(1), "keydown", { key })).toBe(false);
			await expect.element(slots.nth(targetIndex)).toHaveFocus();
		});

		it("stops propagation when ArrowDown moves focus to the empty end slot", async () => {
			const onKeyDown = vi.fn();
			const { slots } = await setup({ onWrapperKeyDown: onKeyDown, defaultValue: "1234" });

			await userEvent.click(slots.nth(1));

			expect(dispatch(slots.nth(1), "keydown", { key: "ArrowDown" })).toBe(false);
			expect(onKeyDown).not.toHaveBeenCalled();
			await expect.element(slots.nth(4)).toHaveFocus();
		});

		it("keeps focus on the empty end slot with ArrowDown", async () => {
			const { slots } = await setup({ defaultValue: "12" });

			await userEvent.click(slots.nth(2));

			expect(dispatch(slots.nth(2), "keydown", { key: "ArrowDown" })).toBe(false);
			await expect.element(slots.nth(2)).toHaveFocus();
		});

		it("keeps focus on the final slot with ArrowDown when the value is complete", async () => {
			const { slots } = await setup({ defaultValue: "123456" });

			await userEvent.click(slots.nth(5));

			expect(dispatch(slots.nth(5), "keydown", { key: "ArrowDown" })).toBe(false);
			await expect.element(slots.nth(5)).toHaveFocus();
		});

		it("does not reselect the final slot when typing the same character", async () => {
			const { slots } = await setup({ defaultValue: "123456" });

			const lastInput = slots.nth(5);

			await userEvent.click(lastInput);

			const select = vi.spyOn(lastInput.element() as HTMLInputElement, "select");

			try {
				await userEvent.keyboard("6");

				expect(select).not.toHaveBeenCalled();
				await expect.element(lastInput).toHaveFocus();
			} finally {
				select.mockRestore();
			}
		});

		it("moves focus to the first slot with Home", async () => {
			const { slots } = await setup({ defaultValue: "1234" });

			await userEvent.click(slots.nth(3));

			await userEvent.keyboard("{Home}");

			await expect.poll(() => document.activeElement).toBe(slots.first().element());
		});

		it("moves focus to the empty end slot with End", async () => {
			const { slots } = await setup({ defaultValue: "1234" });

			await userEvent.click(slots.first());

			await userEvent.keyboard("{End}");

			await expect.poll(() => document.activeElement).toBe(slots.nth(4).element());
		});

		// Dispatched: WebKit closes the page on a real Control or Meta with an arrow.
		it.each(modifierKeys)(
			"moves focus to the field boundaries with %s + arrow keys",
			async (_, modifierKey) => {
				const { slots } = await setup({ defaultValue: "1234" });

				await userEvent.click(slots.nth(2));

				dispatch(slots.nth(2), "keydown", { key: "ArrowLeft", ...modifierKey });
				await expect.poll(() => document.activeElement).toBe(slots.first().element());

				dispatch(slots.first(), "keydown", { key: "ArrowRight", ...modifierKey });
				await expect.poll(() => document.activeElement).toBe(slots.nth(4).element());
			},
		);

		// Dispatched: WebKit closes the page on a real Control or Meta with an arrow.
		it.each(modifierKeys)(
			"moves focus to the field boundaries with %s + arrow keys in RTL",
			async (_, modifierKey) => {
				const { slots } = await setup({ rtl: true, defaultValue: "1234" });

				await userEvent.click(slots.nth(2));

				dispatch(slots.nth(2), "keydown", { key: "ArrowLeft", ...modifierKey });
				await expect.poll(() => document.activeElement).toBe(slots.nth(4).element());

				dispatch(slots.nth(4), "keydown", { key: "ArrowRight", ...modifierKey });
				await expect.poll(() => document.activeElement).toBe(slots.first().element());
			},
		);

		it("keeps arrow and home/end navigation working in readonly mode", async () => {
			const { slots } = await setup({ defaultValue: "1234", readOnly: true });

			await userEvent.click(slots.nth(1));

			await userEvent.keyboard("{ArrowRight}");
			await expect.poll(() => document.activeElement).toBe(slots.nth(2).element());

			await userEvent.keyboard("{Home}");
			await expect.poll(() => document.activeElement).toBe(slots.first().element());

			await userEvent.keyboard("{End}");
			await expect.poll(() => document.activeElement).toBe(slots.nth(4).element());

			await userEvent.keyboard("{ArrowUp}");
			await expect.poll(() => document.activeElement).toBe(slots.first().element());

			await userEvent.keyboard("{ArrowDown}");
			await expect.poll(() => document.activeElement).toBe(slots.nth(4).element());
		});

		it("leaves vertical arrow navigation unhandled in disabled mode", async () => {
			const onKeyDown = vi.fn();
			const { slots } = await setup({
				onWrapperKeyDown: onKeyDown,
				defaultValue: "12",
				disabled: true,
			});

			// Dispatched: a disabled input takes no focus, so no key reaches it.
			const arrowUpEvent = new KeyboardEvent("keydown", {
				bubbles: true,
				cancelable: true,
				key: "ArrowUp",
			});
			const arrowDownEvent = new KeyboardEvent("keydown", {
				bubbles: true,
				cancelable: true,
				key: "ArrowDown",
			});

			expect(dispatch(slots.nth(1), arrowUpEvent)).toBe(true);
			expect(dispatch(slots.nth(1), arrowDownEvent)).toBe(true);
			expect(onKeyDown).toHaveBeenCalledTimes(2);
		});

		it("allows tabbing out of the field from the active slot", async () => {
			const { screen, slots } = await setup({ outside: "Next" });

			await userEvent.click(slots.first());
			await userEvent.keyboard("1");
			await expect.poll(() => document.activeElement).toBe(slots.nth(1).element());

			await userEvent.tab();

			await expect
				.poll(() => document.activeElement)
				.toBe(screen.getByRole("button", { name: "Next" }).element());
		});
	});

	describe("deleting", () => {
		// Dispatched: WebKit leaves the page on a real Backspace that nothing handles.
		it("blocks Delete and Backspace from changing the value in readonly mode", async () => {
			const { slots, values } = await setup({ defaultValue: "1234", readOnly: true });

			await userEvent.click(slots.nth(1));

			dispatch(slots.nth(1), "keydown", { key: "Delete" });
			await expect.poll(values).toEqual(["1", "2", "3", "4", "", ""]);
			await expect.poll(() => document.activeElement).toBe(slots.nth(1).element());

			dispatch(slots.nth(1), "keydown", { key: "Backspace" });
			await expect.poll(values).toEqual(["1", "2", "3", "4", "", ""]);
			await expect.poll(() => document.activeElement).toBe(slots.nth(1).element());
		});

		it("deletes the current character and moves focus to the previous slot on backspace", async () => {
			const { slots, values } = await setup({ defaultValue: "1234" });

			await userEvent.click(slots.nth(1));

			await userEvent.keyboard("{Backspace}");

			await expect.poll(values).toEqual(["1", "3", "4", "", "", ""]);
			await expect.poll(() => document.activeElement).toBe(slots.first().element());
		});

		it("deletes the previous filled slot when backspacing on an empty non-first slot", async () => {
			const { slots, values } = await setup({ defaultValue: "12" });

			await userEvent.click(slots.nth(2));

			await userEvent.keyboard("{Backspace}");

			await expect.poll(values).toEqual(["1", "", "", "", "", ""]);
			await expect.poll(() => document.activeElement).toBe(slots.nth(1).element());
		});

		// Dispatched: WebKit closes the page on a real Control or Meta chord.
		it.each(modifierKeys)("clears all slots with %s + Backspace", async (_, modifierKey) => {
			const { slots, values } = await setup({ defaultValue: "1234" });

			await userEvent.click(slots.nth(2));

			dispatch(slots.nth(2), "keydown", { key: "Backspace", ...modifierKey });

			await expect.poll(values).toEqual(["", "", "", "", "", ""]);
			await expect.poll(() => document.activeElement).toBe(slots.first().element());
		});

		it("keeps focus in place when backspace is canceled", async () => {
			const { slots, values } = await setup({
				defaultValue: "1234",
				onValueChange: (_: string, eventDetails: { cancel: () => void }) => {
					eventDetails.cancel();
				},
			});

			await userEvent.click(slots.nth(1));

			await userEvent.keyboard("{Backspace}");

			await expect.poll(values).toEqual(["1", "2", "3", "4", "", ""]);
			await expect.poll(() => document.activeElement).toBe(slots.nth(1).element());
		});

		it("deletes the current character with Delete without moving focus", async () => {
			const { slots, values } = await setup({ defaultValue: "1234" });

			await userEvent.click(slots.nth(1));

			await userEvent.keyboard("{Delete}");

			const input = slots.nth(1).element() as HTMLInputElement;
			await expect.poll(values).toEqual(["1", "3", "4", "", "", ""]);
			await expect.poll(() => document.activeElement).toBe(input);
			await expect.poll(() => input.selectionStart).toBe(0);
			await expect.poll(() => input.selectionEnd).toBe(1);
		});

		it("selects the previous slot value after backspacing into the first slot", async () => {
			const { slots } = await setup({ defaultValue: "12" });

			await userEvent.click(slots.nth(1));

			await userEvent.keyboard("{Backspace}");

			const first = slots.first().element() as HTMLInputElement;
			await expect.poll(() => document.activeElement).toBe(first);
			await expect.poll(() => first.selectionStart).toBe(0);
			await expect.poll(() => first.selectionEnd).toBe(1);
		});
	});
});
