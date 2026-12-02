// Where focus and the selection go in an OTPField.Input: after typing and pasting (also when the
// change is canceled or invalid), when a later empty slot is focused, on a press, and with the focus
// and blur handlers an app composes onto a slot.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import OTPFieldDemo, { type SlotSpec } from "./fixtures/otp-field-demo.svelte";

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

const cancel = (_: string, eventDetails: { cancel: () => void }) => {
	eventDetails.cancel();
};

function selected(slot: Locator) {
	const input = slot.element() as HTMLInputElement;
	return { start: () => input.selectionStart, end: () => input.selectionEnd };
}

/** The element that has focus, for `expect.poll`. */
const focused = () => document.activeElement;

describe("OTPField.Input", () => {
	describe("focus", () => {
		it("redirects focus to the first empty slot when a later empty slot is focused", async () => {
			const { slots } = await setup({ defaultValue: "12" });

			await userEvent.click(slots.nth(4));

			await expect.poll(focused).toBe(slots.nth(2).element());
		});

		it("moves focus to the next slot after typing", async () => {
			const { slots } = await setup();

			await userEvent.click(slots.first());
			await userEvent.keyboard("1");

			await expect.poll(focused).toBe(slots.nth(1).element());
		});

		it("keeps focus in place when typing is canceled", async () => {
			const { slots, values } = await setup({ onValueChange: cancel });

			await userEvent.click(slots.first());
			await userEvent.keyboard("1");

			await expect.poll(values).toEqual(["", "", "", "", "", ""]);
			await expect.poll(focused).toBe(slots.first().element());
		});

		it("keeps focus in place when paste is canceled", async () => {
			const { slots, values } = await setup({ onValueChange: cancel });

			await userEvent.click(slots.first());
			pasteText(slots.first(), "1234");

			await expect.poll(values).toEqual(["", "", "", "", "", ""]);
			await expect.poll(focused).toBe(slots.first().element());
		});

		it("replaces values from the middle when pasting into a later slot", async () => {
			const { slots, values } = await setup({ defaultValue: "123456" });

			await userEvent.click(slots.nth(2));
			pasteText(slots.nth(2), "99");

			await expect.poll(values).toEqual(["1", "2", "9", "9", "5", "6"]);
			await expect.poll(focused).toBe(slots.nth(4).element());
		});
	});

	describe("selection", () => {
		it("selects the last slot after typing into it for the first time", async () => {
			const { slots } = await setup({ defaultValue: "12345" });

			await userEvent.click(slots.nth(5));
			await userEvent.keyboard("6");

			await expect.poll(focused).toBe(slots.nth(5).element());
			await expect.poll(selected(slots.nth(5)).start).toBe(0);
			await expect.poll(selected(slots.nth(5)).end).toBe(1);
		});

		it("keeps the filled slot selected when typing an invalid character", async () => {
			const { slots } = await setup({ defaultValue: "1" });

			await userEvent.click(slots.first());
			await userEvent.keyboard("a");

			await expect.element(slots.first()).toHaveValue("1");
			await expect.poll(focused).toBe(slots.first().element());
			await expect.poll(selected(slots.first()).start).toBe(0);
			await expect.poll(selected(slots.first()).end).toBe(1);
		});

		it("selects the slot value on mousedown", async () => {
			const { slots } = await setup({ defaultValue: "1" });

			await userEvent.click(slots.first());

			await expect.poll(selected(slots.first()).start).toBe(0);
			await expect.poll(selected(slots.first()).end).toBe(1);
		});
	});

	describe("composed handlers", () => {
		it("allows a composed mousedown handler to prevent focus", async () => {
			const { slots } = await setup({
				length: 2,
				slots: slotSpecs(2, [{ onmousedown: (event: MouseEvent) => event.preventDefault() }]),
			});

			// Dispatched: a real press of this slot would focus it before the handler is read.
			expect(dispatch(slots.first(), "mousedown")).toBe(false);

			await expect.element(slots.first()).not.toHaveFocus();
		});

		it("allows a composed focus handler to prevent internal focus state", async () => {
			const { screen, slots } = await setup({
				length: 1,
				"data-testid": "root",
				slots: slotSpecs(1, [{ onfocus: (event: FocusEvent) => event.preventDefault() }]),
			});

			// A native focus event isn't cancelable, so a cancelable one is dispatched for the
			// prevented default to stick.
			dispatch(slots.first(), "focus", { cancelable: true });

			await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-focused");
		});

		it("allows a composed blur handler to preserve internal focus state", async () => {
			const { screen, slots } = await setup({
				length: 1,
				"data-testid": "root",
				slots: slotSpecs(1, [{ onblur: (event: FocusEvent) => event.preventDefault() }]),
				outside: "Outside",
			});

			const root = screen.getByTestId("root");

			await userEvent.click(slots.first());
			await expect.element(root).toHaveAttribute("data-focused", "");

			// A native blur event isn't cancelable, so a cancelable one is dispatched for the
			// prevented default to stick.
			dispatch(slots.first(), "blur", {
				cancelable: true,
				relatedTarget: screen.getByRole("button", { name: "Outside" }).element(),
			});

			await expect.element(root).toHaveAttribute("data-focused", "");
		});
	});
});
