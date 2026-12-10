// NumberField.Increment: its name and the input it controls, a held press that ends or settles
// (fake time: the hold's delays are behaviour, and under fake time the DOM is read with plain
// `expect` after the kit's `settle()`), the caret a mouse press leaves, and snapOnStep.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

const START_AUTO_CHANGE_DELAY = 400;
const CHANGE_VALUE_TICK_DELAY = 60;
// The touch settle delay of the press-and-hold gesture.
const TOUCH_TIMEOUT = 50;

/** The demo with only the Increment, starting at 0. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, { defaultValue: 0, withDecrement: false, ...props });
	return {
		screen,
		input: screen.getByRole("textbox"),
		button: screen.getByRole("button", { name: "Increase" }),
	};
}

describe("NumberField.Increment", () => {
	describe("ARIA attributes", () => {
		it("has the Increase label", async () => {
			const { button } = await setup({ withInput: false, defaultValue: undefined });
			const label = "Increase";
			await expect.element(button).toHaveAccessibleName(label);
		});

		it("names the input it controls in aria-controls", async () => {
			const { input, button } = await setup({ readOnly: true });
			await expect.element(button).toHaveAttribute("aria-controls", input.element().id);
		});
	});

	describe("press and hold", () => {
		useFakeTime();

		// Dispatched as the original's case does, with the `mouseup` the button's fallback listens
		// for: a real mouse sends none after the press's prevented `pointerdown`, so a real release
		// under an ancestor that stops `pointerup` keeps the hold going (owner question 26).
		it("ends the hold on release when an ancestor stops pointerup from bubbling", async () => {
			const { screen, input, button } = await setup();
			screen.container.addEventListener("pointerup", (event) => event.stopPropagation());

			dispatch(button, "pointerdown", { pointerType: "mouse" });

			expect(input.element()).toHaveValue("1");

			dispatch(button, "pointerup", { pointerType: "mouse" });
			dispatch(button, "mouseup");

			await rest(START_AUTO_CHANGE_DELAY);
			await rest(CHANGE_VALUE_TICK_DELAY);
			await rest(CHANGE_VALUE_TICK_DELAY);

			expect(input.element()).toHaveValue("1");
		});

		it("ends a real held press on release when an ancestor stops pointerup from bubbling", async () => {
			const { screen, input, button } = await setup();
			screen.container.addEventListener("pointerup", (event) => event.stopPropagation());

			await userEvent.hover(button);
			const held = await holdPointer();
			await settle();

			expect(input.element()).toHaveValue("1");

			await held.release();
			await settle();

			await rest(START_AUTO_CHANGE_DELAY);
			await rest(CHANGE_VALUE_TICK_DELAY);
			await rest(CHANGE_VALUE_TICK_DELAY);

			expect(input.element()).toHaveValue("1");
		});

		// Touch presses are dispatched: no browser here emulates a touch pointer.
		it("starts the hold once a touch press settles and ignores its compatibility click", async () => {
			const { input, button } = await setup();

			dispatch(button, "touchstart");
			dispatch(button, "pointerdown", { pointerType: "touch" });

			expect(input.element()).toHaveValue("0");

			await rest(TOUCH_TIMEOUT);

			expect(input.element()).toHaveValue("1");

			await rest(START_AUTO_CHANGE_DELAY);
			await rest(CHANGE_VALUE_TICK_DELAY);
			await rest(CHANGE_VALUE_TICK_DELAY);

			expect(input.element()).toHaveValue("3");

			dispatch(button, "pointerup", { pointerType: "touch" });
			dispatch(button, "touchend");
			dispatch(button, "click", { detail: 1 });

			await rest(CHANGE_VALUE_TICK_DELAY);

			expect(input.element()).toHaveValue("3");
		});

		it("doesn't start the hold when the touch moves like a scroll", async () => {
			const { input, button } = await setup();

			dispatch(button, "touchstart");
			dispatch(button, "pointerdown", { pointerType: "touch", clientX: 0, clientY: 0 });
			dispatch(button, "pointermove", { pointerType: "touch", clientX: 0, clientY: 20 });

			await rest(TOUCH_TIMEOUT);
			await rest(START_AUTO_CHANGE_DELAY);
			await rest(CHANGE_VALUE_TICK_DELAY);

			expect(input.element()).toHaveValue("0");
		});

		it("treats a touch press with several small moves as a tap", async () => {
			const { input, button } = await setup();

			dispatch(button, "touchstart");
			dispatch(button, "pointerdown", { pointerType: "touch", clientX: 0, clientY: 0 });
			dispatch(button, "pointermove", { pointerType: "touch", clientX: 1, clientY: 0 });
			dispatch(button, "pointermove", { pointerType: "touch", clientX: 2, clientY: 0 });
			dispatch(button, "pointermove", { pointerType: "touch", clientX: 3, clientY: 0 });

			await rest(TOUCH_TIMEOUT);
			await rest(START_AUTO_CHANGE_DELAY);

			expect(input.element()).toHaveValue("0");

			dispatch(button, "pointerup", { pointerType: "touch" });
			dispatch(button, "touchend");
			dispatch(button, "click", { detail: 1 });

			expect(input.element()).toHaveValue("1");
		});
	});

	it("puts the caret at the end of the input when a mouse press focuses it", async () => {
		const { input, button } = await setup({ defaultValue: 100 });
		const element = input.element() as HTMLInputElement;

		await userEvent.click(button);

		expect(document.activeElement).toBe(element);
		expect(element.selectionStart).toBe(element.value.length);
		expect(element.selectionEnd).toBe(element.value.length);
	});

	describe("prop: snapOnStep", () => {
		it("increments by the exact step without rounding when snapOnStep is false", async () => {
			const { input, button } = await setup({ defaultValue: 2.7, step: 2, snapOnStep: false });

			await userEvent.click(button);

			await expect.element(input).toHaveValue((4.7).toLocaleString());
		});

		it("snaps each increment when snapOnStep is true", async () => {
			const { input, button } = await setup({ defaultValue: 1.3, snapOnStep: true });

			await userEvent.click(button);

			await expect.element(input).toHaveValue("2");

			await userEvent.fill(input, "1.9");
			await userEvent.click(button);

			await expect.element(input).toHaveValue("2");

			await userEvent.fill(input, "-0.2");
			await userEvent.click(button);

			await expect.element(input).toHaveValue("0");
		});

		it("snaps increments to the grid that starts at min", async () => {
			const { input, button } = await setup({ defaultValue: 1, min: 1, step: 2, snapOnStep: true });

			await userEvent.click(button);
			await expect.element(input).toHaveValue("3");

			await userEvent.click(button);
			await expect.element(input).toHaveValue("5");

			await userEvent.fill(input, "1.112");
			await userEvent.click(button);
			await expect.element(input).toHaveValue("3");

			await userEvent.fill(input, "0.999");
			await userEvent.click(button);
			await expect.element(input).toHaveValue("1");
		});
	});
});
