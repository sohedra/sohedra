// Field.Control: validating on change, the filled state from defaults, controlled and remounted
// values, a cancelled change, a script's value change, data-focused, an input event that brings no
// new text, a null aria-describedby, and its id.

import { type ComponentProps, createRawSnippet } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import FieldBound from "./fixtures/field-bound.svelte";
import FieldControlInFieldset from "./fixtures/field-control-in-fieldset.svelte";
import FieldDemo from "./fixtures/field-demo.svelte";

/** The demo, with its parts. */
async function setup(props: ComponentProps<typeof FieldDemo> = {}) {
	const screen = await render(FieldDemo, props);
	return {
		screen,
		root: screen.getByTestId("root"),
		control: screen.getByRole("textbox"),
		input: () => screen.getByRole("textbox").element() as HTMLInputElement,
	};
}

/** A render snippet that spreads nothing onto a `<div>`. */
const divSnippet = createRawSnippet(() => ({ render: () => "<div></div>" }));

describe("Field.Control", () => {
	describe("validation", () => {
		it("validates once when the user changes it", async () => {
			const validate = vi.fn();
			const { control } = await setup({ root: { validationMode: "onChange", validate } });

			await userEvent.fill(control, "a");

			await expect.poll(() => validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe("a");
		});

		it("shows a required error when a prefilled value is cleared", async () => {
			const { screen, control } = await setup({
				root: { validationMode: "onChange" },
				control: { defaultValue: "value", required: true },
				errors: [{ match: "valueMissing", text: "Required" }],
			});

			await userEvent.clear(control);

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			expect(screen.getByText("Required").query()).not.toBe(null);
		});

		it("doesn't validate or change when onValueChange cancels the change", async () => {
			const validate = vi.fn(() => null);
			const { root, control } = await setup({
				root: { validationMode: "onChange", validate },
				control: {
					onValueChange: (_value: string, details: { cancel: () => void }) => details.cancel(),
				},
			});

			await userEvent.fill(control, "a");

			// The cancelled change doesn't happen.
			await expect.element(control).toHaveValue("");
			expect(validate).not.toHaveBeenCalled();
			await expect.element(root).not.toHaveAttribute("data-dirty");
		});
	});

	describe("filled", () => {
		it("starts filled when the control is prefilled", async () => {
			const { root } = await setup({ control: { defaultValue: "foo" } });

			await expect.element(root).toHaveAttribute("data-filled", "");
		});

		it("doesn't start filled for an empty controlled value", async () => {
			const { root } = await setup({ control: { value: "", onValueChange: () => {} } });

			await expect.element(root).not.toHaveAttribute("data-filled");
		});

		it("starts filled from a controlled value on a custom element", async () => {
			const { root } = await setup({
				control: { value: "value", onValueChange: () => {}, render: divSnippet },
			});

			await expect.element(root).toHaveAttribute("data-filled", "");
		});

		it("clears when a controlled control is swapped for an empty one", async () => {
			const { screen, root } = await setup({
				control: { value: "value", onValueChange: () => {} },
			});

			await expect.element(root).toHaveAttribute("data-filled", "");

			await screen.rerender({ swapTo: { value: "", onValueChange: () => {} } });

			await expect.element(root).not.toHaveAttribute("data-filled");
		});

		it("clears when an uncontrolled control is swapped for an empty one", async () => {
			const { screen, root } = await setup({ control: { defaultValue: "value" } });

			await expect.element(root).toHaveAttribute("data-filled", "");

			await screen.rerender({ swapTo: { defaultValue: "" } });

			await expect.element(root).not.toHaveAttribute("data-filled");
		});
	});

	describe("defaultValue", () => {
		it("takes a changing defaultValue without warning", async () => {
			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			onTestFinished(() => errorSpy.mockRestore());
			const { screen, root, control } = await setup({ control: { defaultValue: "" } });

			await expect.element(root).not.toHaveAttribute("data-filled");

			await screen.rerender({ control: { defaultValue: "value" } });

			await expect.element(control).toHaveValue("value");
			await expect.element(root).toHaveAttribute("data-filled", "");
			expect(errorSpy).not.toHaveBeenCalled();
		});

		it("keeps the filled state of the edited value when defaultValue changes", async () => {
			const { screen, root, control } = await setup({ control: { defaultValue: "" } });

			await userEvent.fill(control, "typed");
			await expect.element(root).toHaveAttribute("data-filled", "");

			await screen.rerender({ control: { defaultValue: "next" } });
			await screen.rerender({ control: { defaultValue: "" } });

			await expect.element(control).toHaveValue("typed");
			await expect.element(root).toHaveAttribute("data-filled", "");
		});

		it("stays uncontrolled without a value when the parent renders again", async () => {
			const { screen, root, control } = await setup({ control: { defaultValue: "" } });

			await userEvent.fill(control, "typed");
			await screen.rerender({ control: { defaultValue: "", "aria-label": "Name" } });

			await expect.element(control).toHaveValue("typed");
			await expect.element(root).toHaveAttribute("data-filled");
		});

		it("takes a new defaultValue while the value still equals the previous one", async () => {
			const validate = vi.fn(() => null);
			const { screen, root, control } = await setup({
				root: { validationMode: "onChange", validate },
				control: { defaultValue: "a" },
			});

			await screen.rerender({
				root: { validationMode: "onChange", validate },
				control: { defaultValue: "b" },
			});

			await expect.element(control).toHaveValue("b");
			await expect.element(root).not.toHaveAttribute("data-dirty");
			expect(validate).not.toHaveBeenCalled();
		});

		// A script sets the value: the case is a script's change, which no typing makes.
		it("doesn't go back to defaultValue when a script empties the value and it is focused", async () => {
			const { control, input } = await setup({ control: { defaultValue: "foo" } });

			expect(input().value).toBe("foo");

			input().value = "";

			expect(input().value).toBe("");

			await userEvent.click(control);

			expect(input().value).toBe("");
		});

		// A script sets the value: the case is a script's change, which no typing makes.
		it("doesn't go back to defaultValue when a script changes the value and it is focused", async () => {
			const { control, input } = await setup({ control: { defaultValue: "foo" } });

			expect(input().value).toBe("foo");

			input().value = "abc";

			expect(input().value).toBe("abc");

			await userEvent.click(control);

			expect(input().value).toBe("abc");
		});
	});

	describe("data-focused", () => {
		it("leaves the field once the field becomes disabled", async () => {
			const { screen, root, control } = await setup();

			await userEvent.click(control);
			await expect.element(root).toHaveAttribute("data-focused", "");

			await screen.rerender({ root: { disabled: true } });

			await expect.element(root).not.toHaveAttribute("data-focused");
		});

		it("comes back once the control is enabled again and focused", async () => {
			const { screen, root, control } = await setup();

			await userEvent.click(control);
			await expect.element(root).toHaveAttribute("data-focused", "");

			await screen.rerender({ control: { disabled: true } });
			await expect.element(root).not.toHaveAttribute("data-focused");

			// Focus goes elsewhere: a click on the description, which takes no focus.
			await userEvent.click(screen.getByTestId("description"));

			await screen.rerender({ control: { disabled: false } });
			await expect.element(root).not.toHaveAttribute("data-focused");

			await userEvent.click(control);
			await expect.element(root).toHaveAttribute("data-focused", "");
		});
	});

	// An `input` event whose text equals the value is no change, so `onValueChange` is not called.
	describe("when an input event brings the current text", () => {
		it("doesn't call onValueChange, and still does for a different text", async () => {
			const onValueChange = vi.fn();
			const screen = await render(FieldBound, {
				initial: "abc",
				mode: "one-way",
				control: { onValueChange },
			});
			const input = screen.getByRole("textbox").element() as HTMLInputElement;
			await expect.element(screen.getByRole("textbox")).toHaveValue("abc");

			// No typing sends an input event without changing the text: it is dispatched.
			dispatch(input, "input");
			expect(onValueChange).not.toHaveBeenCalled();

			await userEvent.fill(screen.getByRole("textbox"), "abcd");
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]![0]).toBe("abcd");
		});
	});

	it("is described by the field's messages alone when its aria-describedby is null", async () => {
		const screen = await render(FieldDemo, { control: { "aria-describedby": null } });

		await expect
			.element(screen.getByRole("textbox"))
			.toHaveAttribute("aria-describedby", screen.getByTestId("description").element().id);
	});

	describe("prop: id", () => {
		it.each([undefined, null])(
			"keeps the generated id the label points at when it is %s",
			async (id) => {
				const screen = await render(FieldDemo, { control: { id } });

				const controlId = screen.getByRole("textbox").element().id;
				expect(controlId).not.toBe("");
				await expect.element(screen.getByTestId("label")).toHaveAttribute("for", controlId);
			},
		);
	});
});

describe("Field.Control in a Fieldset", () => {
	it("is disabled in a disabled Fieldset, outside a Field", async () => {
		const screen = await render(FieldControlInFieldset, { disabled: true });
		const control = screen.getByRole("textbox");

		await expect.element(control).toHaveAttribute("data-disabled");
		await expect.element(control).toHaveAttribute("disabled");
	});

	it("stays enabled in an enabled Fieldset", async () => {
		const screen = await render(FieldControlInFieldset, { disabled: false });
		const control = screen.getByRole("textbox");

		await expect.element(control).not.toHaveAttribute("data-disabled");

		await userEvent.type(control, "a");

		await expect.element(control).toHaveValue("a");
	});
});
