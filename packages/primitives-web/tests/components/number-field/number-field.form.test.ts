// NumberField in a form: the form its inputs belong to, the unnamed hidden input's size, and the
// `input` and `change` events the hidden number input fires for the user's steps (button, key,
// wheel, scrub) and not otherwise.
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { recordInputEvents } from "../../kit/kit-form.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import NumberFieldInForm from "./fixtures/number-field-in-form.svelte";

/** The full demo named `amount` in a form, and the events its hidden input fires from now on. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldInForm, {
		full: true,
		name: "amount",
		defaultValue: 0,
		...props,
	});
	const hidden = document.querySelector<HTMLInputElement>('input[name="amount"]')!;
	return {
		screen,
		hidden,
		input: screen.getByRole("textbox"),
		increment: screen.getByRole("button", { name: "Increase" }),
		events: recordInputEvents(hidden),
	};
}

/** The visible text input of the only number field on the page. */
function visibleInput() {
	return document.querySelector<HTMLInputElement>("input:not([aria-hidden])")!;
}

describe("NumberField.Root", () => {
	describe("with a form named by `form`", () => {
		it("gives the visible input that form, so it doesn't block the form it sits in", async () => {
			const onFormSubmit = vi.fn();
			const screen = await render(NumberFieldInForm, {
				form: "other",
				required: true,
				name: "amount",
				onFormSubmit,
			});

			await expect.element(screen.getByRole("textbox")).toHaveAttribute("form", "other");
			await userEvent.click(screen.getByRole("button", { name: "Submit" }));
			await vi.waitFor(() => expect(onFormSubmit).toHaveBeenCalledTimes(1));
		});

		it("lets the Input's own `form` win over the one the Root gives it", async () => {
			const inputForm = document.body.appendChild(document.createElement("form"));
			inputForm.id = "input-form";
			onTestFinished(() => inputForm.remove());
			// The full demo passes `inputProps` on to its Input.
			const props: Record<string, unknown> = {
				full: true,
				form: "other",
				inputProps: { form: "input-form" },
			};
			await render(NumberFieldInForm, props);

			expect(visibleInput().form).toBe(inputForm);
		});

		it("blocks only the form it names, and submits its value there once valid", async () => {
			const onFormSubmit = vi.fn();
			const onOtherSubmit = vi.fn(() =>
				new FormData(document.querySelector<HTMLFormElement>("#other")!).getAll("quantity"),
			);
			const screen = await render(NumberFieldInForm, {
				form: "other",
				name: "quantity",
				required: true,
				onFormSubmit,
				onOtherSubmit,
			});

			await userEvent.click(screen.getByRole("button", { name: "Submit", exact: true }));
			await vi.waitFor(() => expect(onFormSubmit).toHaveBeenCalledOnce());

			await userEvent.click(screen.getByRole("button", { name: "Submit other" }));
			expect(onOtherSubmit).not.toHaveBeenCalled();

			await userEvent.type(screen.getByRole("textbox"), "12");
			await userEvent.click(screen.getByRole("button", { name: "Submit other" }));
			await vi.waitFor(() => expect(onOtherSubmit).toHaveBeenCalledOnce());
			expect(onOtherSubmit).toHaveReturnedWith(["12"]);
		});

		it("moves both inputs to the form `form` names, and back to their own once it is removed", async () => {
			const screen = await render(NumberFieldInForm, { full: true, form: "other" });
			const input = visibleInput();
			const hidden = document.querySelector<HTMLInputElement>("input[aria-hidden][type=number]")!;
			const other = document.getElementById("other");
			expect(input.form).toBe(other);
			expect(hidden.form).toBe(other);

			await screen.rerender({ form: undefined });

			const own = screen.getByTestId("form").element();
			await vi.waitFor(() => expect(input.form).toBe(own));
			expect(hidden.form).toBe(own);
		});
	});

	describe("the hidden input's size", () => {
		it("sits at the viewport's corner with no size while unnamed, until it fails validation", async () => {
			await render(NumberFieldInForm, { required: true });
			const input = document.querySelector<HTMLInputElement>("input[aria-hidden][type=number]")!;
			expect(input.getBoundingClientRect()).toMatchObject({ top: 0, left: 0, width: 0, height: 0 });

			expect(input.checkValidity()).toBe(false);

			expect(input.getBoundingClientRect()).toMatchObject({ width: 1, height: 1 });
		});
	});

	describe("the hidden input's events", () => {
		it("fires input then change, once, when the Increment is pressed", async () => {
			const { input, increment, events } = await setup();

			await userEvent.click(increment);

			await expect.element(input).toHaveValue("1");
			expect(events).toEqual(["input 1", "change 1"]);
		});

		it("fires input then change, once, when an arrow key steps the value", async () => {
			const { input, events } = await setup();

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowDown}");

			await expect.element(input).toHaveValue("-1");
			expect(events).toEqual(["input -1", "change -1"]);
		});

		it("fires input then change, once, when the wheel steps the focused input", async () => {
			const { input, events } = await setup({ allowWheelScrub: true });

			await userEvent.click(input);
			await userEvent.wheel(input, { delta: { y: -100 } });

			await expect.element(input).toHaveValue("1");
			expect(events).toEqual(["input 1", "change 1"]);
		});

		it("fires input then change, once, for each step of a scrub", async () => {
			const { screen, input, events } = await setup({
				scrubAreaProps: { "data-testid": "scrub-area" },
			});
			// The locked pointer's movement is dispatched; a lock the browser could grant stays off.
			const lock = vi
				.spyOn(Element.prototype, "requestPointerLock")
				.mockRejectedValue(new DOMException("Pointer lock denied.", "NotAllowedError"));
			const scrubArea = screen.getByTestId("scrub-area");

			dispatch(scrubArea, "pointerdown", { clientX: 0, clientY: 0 });
			dispatch(scrubArea, "pointermove", { clientX: 3, clientY: 0, movementX: 3 });
			await expect.element(input).toHaveValue("3");
			dispatch(scrubArea, "pointermove", { clientX: 5, clientY: 0, movementX: 2 });
			await expect.element(input).toHaveValue("5");
			dispatch(window, "pointerup");
			lock.mockRestore();

			expect(events).toEqual(["input 3", "change 3", "input 5", "change 5"]);
		});

		it("fires nothing for typing, which the visible input announces itself", async () => {
			const { screen, hidden, input, events } = await setup({ defaultValue: undefined });
			const visibleEvents: string[] = [];
			screen
				.getByTestId("form")
				.element()
				.addEventListener("input", (event) => {
					if (event.target === input.element()) {
						visibleEvents.push("input");
					}
				});

			await userEvent.type(input, "5");
			await tabAway();

			expect(hidden.value).toBe("5");
			expect(visibleEvents).toEqual(["input"]);
			expect(events).toEqual([]);
		});

		it("fires nothing for a value the app sets", async () => {
			const { screen, hidden, events } = await setup({ defaultValue: undefined, value: 1 });

			await screen.rerender({ value: 3 });

			await expect.poll(() => hidden.value).toBe("3");
			expect(events).toEqual([]);
		});

		it("fires nothing for a step the app cancels", async () => {
			const { input, increment, events } = await setup({
				onValueChange: (_value: unknown, details: { cancel(): void }) => details.cancel(),
			});

			await userEvent.click(increment);

			await expect.element(input).toHaveValue("0");
			expect(events).toEqual([]);
		});

		it("fires nothing for a step past the maximum, which changes nothing", async () => {
			const { input, events } = await setup({ max: 0 });

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowUp}");

			await expect.element(input).toHaveValue("0");
			expect(events).toEqual([]);
		});

		it("fires nothing more for a value a browser's autofill sets", async () => {
			const { input, hidden, events } = await setup();

			hidden.value = "7";
			dispatch(hidden, "input");

			await expect.element(input).toHaveValue("7");
			expect(events).toEqual(["input 7"]);
		});
	});
});
