// Field.Control in a form: a plain `<form>`'s submission and reset, a Form's reset, an input
// event a listener cancels, and the custom validity message it shares with code outside the field.

import { type ComponentProps, flushSync, mount, unmount } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { deferredValidator } from "../../kit/kit-form.js";
import { nextTask } from "../../kit/kit-frames.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import FieldBoundInForm from "./fixtures/field-bound-in-form.svelte";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldInForm from "./fixtures/field-in-form.svelte";

const minLength = (value: unknown) => (String(value).length < 3 ? "too short" : null);

/** The control in a Form or a plain form, with the form's parts. */
async function setup(props: ComponentProps<typeof FieldBoundInForm> = {}) {
	const screen = await render(FieldBoundInForm, props);
	return {
		screen,
		root: screen.getByTestId("root"),
		control: screen.getByTestId("control"),
		input: () => screen.getByTestId("control").element() as HTMLInputElement,
		error: screen.getByTestId("error"),
		value: screen.getByTestId("value"),
		form: () => screen.getByTestId("form").element() as HTMLFormElement,
		reset: () => userEvent.click(screen.getByRole("button", { name: "Reset" })),
	};
}

/**
 * A readonly control takes no typing: the value a script gives it reaches the field through a
 * dispatched input event.
 */
function scriptInput(control: Locator, value: string) {
	const input = control.element() as HTMLInputElement;
	input.value = value;
	dispatch(input, "input");
}

describe("Field.Control", () => {
	describe("in a plain form", () => {
		it("validates, sets aria-invalid and shows errors without a Form", async () => {
			const { root, control, input, error } = await setup({
				plain: true,
				initial: "",
				root: { name: "email", validationMode: "onBlur" },
				control: { type: "email" },
				withError: true,
			});

			await userEvent.click(control);
			await userEvent.fill(control, "nope");
			await tabAway();

			await expect.element(root).toHaveAttribute("data-invalid", "");
			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			await expect.element(error).toHaveTextContent(input().validationMessage);
		});

		it("submits the control's name and value", async () => {
			const onSubmit = vi.fn((event: SubmitEvent) =>
				new FormData(event.currentTarget as HTMLFormElement).get("email"),
			);
			const { screen } = await setup({
				plain: true,
				initial: "one@example.com",
				root: { name: "email" },
				onSubmit,
			});

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			expect(onSubmit.mock.results.at(-1)?.value).toBe("one@example.com");
		});

		// The control resets a task after the `reset` event, once the browser reset the input.
		describe("on a reset", () => {
			it("restores defaultValue and writes it through bind:value, without onValueChange", async () => {
				const onValueChange = vi.fn();
				const { control, value, reset } = await setup({
					plain: true,
					control: { defaultValue: "start", onValueChange },
				});

				await userEvent.fill(control, "edited");
				await expect.element(value).toHaveTextContent("edited");
				onValueChange.mockClear();

				await reset();

				await expect.element(control).toHaveValue("start");
				await expect.element(value).toHaveTextContent("start");
				expect(onValueChange).not.toHaveBeenCalled();
			});

			it("clears dirty when the reset value is the initial value", async () => {
				const { root, control, reset } = await setup({
					plain: true,
					control: { defaultValue: "start" },
				});

				await userEvent.fill(control, "edited");
				await expect.element(root).toHaveAttribute("data-dirty", "");

				await reset();

				await expect.element(root).not.toHaveAttribute("data-dirty");
				await expect.element(root).toHaveAttribute("data-filled", "");
			});

			it("keeps touched, which only the touched prop clears", async () => {
				const { root, control, reset } = await setup({
					plain: true,
					control: { defaultValue: "start" },
				});

				await userEvent.click(control);
				await tabAway();
				await expect.element(root).toHaveAttribute("data-touched", "");

				await reset();
				await nextTask();

				await expect.element(root).toHaveAttribute("data-touched", "");
			});

			it("leaves no error for the previous value", async () => {
				const { control, input, error, reset } = await setup({
					plain: true,
					root: { validationMode: "onChange", validate: minLength },
					control: { defaultValue: "start" },
					withError: true,
				});

				await userEvent.fill(control, "ab");
				await expect.element(error).toHaveTextContent("too short");

				await reset();

				await expect.poll(() => error.query()).toBe(null);
				await expect.element(control).not.toHaveAttribute("aria-invalid");
				expect(input().validationMessage).toBe("");
			});

			// A reset drops pending validation and leaves the field neutral; it doesn't validate the
			// reset value.
			it("ignores an async result for the previous value and stays neutral", async () => {
				const { validate: deferred, byValue } = deferredValidator();
				const validate = vi.fn(deferred);
				const { root, control, error, reset } = await setup({
					plain: true,
					root: { validationMode: "onChange", validate },
					control: { defaultValue: "start" },
					withError: true,
				});

				await userEvent.fill(control, "ab");
				await reset();
				await expect.element(control).toHaveValue("start");

				byValue.ab!("too short");
				await nextTask();

				expect(validate).toHaveBeenCalledTimes(1);
				expect(error.query()).toBe(null);
				await expect.element(root).not.toHaveAttribute("data-valid");
				await expect.element(root).not.toHaveAttribute("data-invalid");
			});

			it("doesn't reset once the reset is cancelled", async () => {
				const { control, value, form, reset } = await setup({
					plain: true,
					control: { defaultValue: "start" },
				});

				await userEvent.fill(control, "edited");
				form().addEventListener("reset", (event) => event.preventDefault(), { once: true });

				await reset();
				await nextTask();

				await expect.element(control).toHaveValue("edited");
				await expect.element(value).toHaveTextContent("edited");
			});

			it("leaves no stale onBlur error, clears dirty and keeps touched", async () => {
				const { root, control, error, reset } = await setup({
					plain: true,
					root: { validationMode: "onBlur" },
					control: { required: true, defaultValue: "" },
					withError: true,
				});

				await userEvent.click(control);
				await userEvent.fill(control, "a");
				await userEvent.clear(control);
				await tabAway();
				await expect.element(root).toHaveAttribute("data-invalid");
				await expect.element(root).toHaveAttribute("data-touched");

				await reset();

				await expect.element(root).not.toHaveAttribute("data-invalid");
				await expect.element(root).not.toHaveAttribute("data-valid");
				await expect.element(root).not.toHaveAttribute("data-dirty");
				await expect.element(root).toHaveAttribute("data-touched");
				expect(error.query()).toBe(null);
				await expect.element(control).not.toHaveAttribute("aria-invalid");

				// `valueMissing` stays quiet until the user changes the value again.
				await userEvent.click(control);
				await tabAway();
				await expect.element(root).not.toHaveAttribute("data-invalid");
			});

			it("resets inside a shadow root", async () => {
				const host = document.body.appendChild(document.createElement("div"));
				const shadow = host.attachShadow({ mode: "open" });
				const app = mount(FieldBoundInForm, {
					target: shadow.appendChild(document.createElement("div")),
					props: { plain: true, control: { defaultValue: "start" } },
				});
				flushSync();
				onTestFinished(() => {
					void unmount(app);
					host.remove();
				});
				const get = <E extends HTMLElement>(id: string) =>
					shadow.querySelector<E>(`[data-testid="${id}"]`)!;

				await userEvent.fill(get("control"), "edited");
				await expect.element(get("value")).toHaveTextContent("edited");
				await expect.element(get("root")).toHaveAttribute("data-dirty");

				await userEvent.click(shadow.querySelector<HTMLElement>('button[type="reset"]')!);

				await expect.element(get("control")).toHaveValue("start");
				await expect.element(get("value")).toHaveTextContent("start");
				await expect.element(get("root")).not.toHaveAttribute("data-dirty");
			});
		});
	});

	describe("in a Form", () => {
		it("clears the field's Form errors on a reset", async () => {
			const screen = await render(FieldInForm, {
				form: { errors: { email: "Already taken" } },
				root: { name: "email" },
			});
			const root = screen.getByTestId("root");
			await expect.element(root).toHaveAttribute("data-invalid");

			await userEvent.click(screen.getByRole("button", { name: "Reset" }));

			await expect.element(root).not.toHaveAttribute("data-invalid");
			expect(screen.getByTestId("error").query()).toBe(null);
		});

		it("neither clears errors nor validates when a listener cancels the input", async () => {
			const validate = vi.fn();
			const handleValueChange = vi.fn();
			const { screen, input } = await setup({
				errors: { message: "Server error" },
				root: { name: "message", validationMode: "onChange", validate },
				control: { onValueChange: handleValueChange },
				withError: true,
			});
			await expect.element(screen.getByText("Server error")).toBeInTheDocument();

			// A typed input event can't be cancelled: the cancelled event is the case, so it is
			// dispatched.
			input().addEventListener("input", (event) => event.preventDefault(), {
				capture: true,
				once: true,
			});
			input().value = "a";
			input().dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));
			flushSync();

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(validate).not.toHaveBeenCalled();
			expect(screen.getByText("Server error").query()).not.toBe(null);
		});
	});

	// A script's setCustomValidity() is the case in each of these: code outside the field sets a
	// message the field must keep or restore.
	describe("custom validity set outside the field", () => {
		async function setupDemo(props: ComponentProps<typeof FieldDemo>) {
			const screen = await render(FieldDemo, props);
			return {
				screen,
				control: screen.getByRole("textbox"),
				input: () => screen.getByRole("textbox").element() as HTMLInputElement,
				error: screen.getByTestId("error"),
			};
		}

		it("is kept when the Form submits", async () => {
			const onFormSubmit = vi.fn();
			const screen = await render(FieldInForm, {
				form: { onFormSubmit },
				root: { name: "external" },
			});
			const input = screen.getByRole("textbox").element() as HTMLInputElement;

			input.setCustomValidity("external error");

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("external error");
			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(input.validationMessage).toBe("external error");
		});

		it("is ignored on a control barred from validation", async () => {
			const onFormSubmit = vi.fn();
			const screen = await render(FieldInForm, {
				form: { onFormSubmit },
				root: { name: "field", validationMode: "onChange" },
				control: { readonly: true },
			});
			const control = screen.getByRole("textbox");
			const input = control.element() as HTMLInputElement;

			expect(input.willValidate).toBe(false);
			input.setCustomValidity("external error");

			scriptInput(control, "abc");

			await expect.element(control).not.toHaveAttribute("data-invalid");
			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			await expect.poll(() => onFormSubmit).toHaveBeenCalledTimes(1);
		});

		it("is kept when the field validates on change", async () => {
			const { control, input, error } = await setupDemo({ root: { validationMode: "onChange" } });

			input().setCustomValidity("external error");

			await userEvent.fill(control, "abc");

			await expect.element(control).toHaveAttribute("data-invalid", "");
			await expect.element(error).toHaveTextContent("external error");
			expect(input().validationMessage).toBe("external error");
		});

		it("is kept when the field revalidates on change", async () => {
			const { control, input, error } = await setupDemo({
				root: { validationMode: "onBlur" },
				control: { required: true },
			});

			await userEvent.click(control);
			await userEvent.fill(control, "a");
			await userEvent.clear(control);
			await tabAway();
			await expect.element(control).toHaveAttribute("data-invalid", "");

			input().setCustomValidity("external error");
			await userEvent.fill(control, "abc");

			await expect.element(error).toHaveTextContent("external error");
			expect(input().validationMessage).toBe("external error");
			await expect.element(control).toHaveAttribute("data-invalid", "");
		});

		it("keeps other native errors held back while it stays", async () => {
			const handleValidity = vi.fn();
			const { screen, control, input } = await setupDemo({
				root: { name: "field", validationMode: "onBlur" },
				control: { type: "email", required: true },
				errors: [{ testid: "type-mismatch", match: "typeMismatch", text: "invalid email" }],
				onValidity: handleValidity,
			});

			await userEvent.click(control);
			await userEvent.fill(control, "a");
			await userEvent.clear(control);
			await tabAway();
			await expect.element(control).toHaveAttribute("data-invalid", "");

			input().setCustomValidity("external error");
			await userEvent.fill(control, "abc");

			await expect.poll(() => handleValidity.mock.lastCall?.[0].errors).toEqual(["external error"]);
			expect(screen.getByTestId("type-mismatch").query()).toBe(null);
			expect(handleValidity.mock.lastCall?.[0].validity.typeMismatch).toBe(false);
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(false);
		});

		it("comes back when the field's own message displaced it", async () => {
			const { control, input, error } = await setupDemo({
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "bad" ? "custom error" : null),
				},
			});

			input().setCustomValidity("external error");

			await userEvent.fill(control, "bad");

			await expect.poll(() => input().validationMessage).toBe("custom error");

			await userEvent.fill(control, "good");

			await expect.poll(() => input().validationMessage).toBe("external error");
			await expect.element(error).toHaveTextContent("external error");
		});

		it("doesn't come back once withdrawn while the field's own message was set", async () => {
			const { control, input, error } = await setupDemo({
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "bad" ? "custom error" : null),
				},
			});

			input().setCustomValidity("external error");

			await userEvent.fill(control, "bad");

			await expect.poll(() => input().validationMessage).toBe("custom error");

			input().setCustomValidity("");

			await userEvent.fill(control, "good");

			await expect.poll(() => input().validationMessage).toBe("");
			expect(error.query()).toBe(null);
		});

		it("isn't overwritten by the field's own message on a barred control", async () => {
			const { screen, control, input, error } = await setupDemo({
				root: { validationMode: "onChange", validate: () => "custom error" },
				control: { readonly: true },
			});

			input().setCustomValidity("external error");

			scriptInput(control, "abc");

			await expect.element(error).toHaveTextContent("custom error");

			await screen.rerender({ control: { readonly: false } });

			await expect.poll(() => input().validationMessage).toBe("external error");
		});
	});

	describe("the field's own custom validity", () => {
		async function setupDemo(props: ComponentProps<typeof FieldDemo>) {
			const screen = await render(FieldDemo, props);
			return {
				screen,
				control: screen.getByRole("textbox"),
				input: () => screen.getByRole("textbox").element() as HTMLInputElement,
				error: screen.getByTestId("error"),
			};
		}

		it("is cleared once its validator passes", async () => {
			const { control, input, error } = await setupDemo({
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "bad" ? "custom error\r\nmore" : null),
				},
			});

			await userEvent.fill(control, "bad");

			await expect.poll(() => input().validationMessage).toBe("custom error\nmore");

			await userEvent.fill(control, "good");

			await expect.poll(() => input().validationMessage).toBe("");
			expect(error.query()).toBe(null);
		});

		it("is cleared on a control that became disabled", async () => {
			let failing = true;
			const validate = () => (failing ? "custom error" : null);
			const { screen, input } = await setupDemo({
				root: { validate },
				control: { disabled: false },
			});

			screen.component.validate();

			await expect.poll(() => input().validationMessage).toBe("custom error");

			await screen.rerender({ control: { disabled: true } });
			failing = false;
			screen.component.validate();
			await screen.rerender({ control: { disabled: false } });

			await expect.poll(() => input().validationMessage).toBe("");
		});

		it("doesn't take a native message for one it displaced", async () => {
			const { control, input } = await setupDemo({
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "bad" ? "custom error" : null),
				},
				control: { type: "email" },
			});

			await userEvent.fill(control, "bad");
			await expect.poll(() => input().validationMessage).toBe("custom error");

			await userEvent.fill(control, "a@b.co");

			await expect.poll(() => input().validity.customError).toBe(false);
			expect(input().validationMessage).toBe("");
		});
	});
});
