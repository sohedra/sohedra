// The suite every control in a Field runs (Switch, Checkbox, Field.Control, Select, then each value
// control): the states it shares with every field part, focus without a blur, each validation mode,
// a value set on its native input from outside, and its links to Field.Label and Field.Description.
import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { dispatch } from "../kit/kit-events.js";
import { hiddenInput } from "../kit/kit-form.js";
import { tabAway } from "../kit/kit-keyboard.js";

/**
 * Describes a control in a Field to the suite: its role, the fixtures that place it in a Field,
 * and how a user gives it a value and takes it away.
 */
export type FieldControlSetup = {
	/** The role the control's element has. Nothing else in the fixtures has it. */
	role: "switch" | "checkbox" | "textbox" | "combobox";
	/**
	 * The control in a Field.Root (`data-testid="root"`) with a Field.Label (`data-testid="label"`,
	 * text "Label") before it and a Field.Description (`data-testid="description"`) and a
	 * Field.Error (`data-testid="error"`) after it. Takes `root` for Field.Root, `control` for the
	 * control, and `mounted: false` to leave the control out. Nothing before the control is
	 * tabbable.
	 */
	inField: Component<FieldControlFixtureProps>;
	/**
	 * The control in a Field.Root in a Form, with a Field.Error (`data-testid="error"`) and a
	 * "Submit" button. Takes `root` and `control`.
	 */
	inForm: Component<FieldControlFixtureProps>;
	/**
	 * Gives the control a value as a user does (presses a switch, types into a text box, chooses an
	 * item), and resolves once the control holds it.
	 */
	fill: (control: Locator) => Promise<void>;
	/**
	 * Takes the value away again as a user does (presses the switch again, clears the text,
	 * chooses the item that stands for no value).
	 */
	clear: (control: Locator) => Promise<void>;
	/** The type of the hidden input a checked control keeps its value in, if it has one. */
	hiddenInput?: "checkbox";
	/**
	 * Gives the control's native input a value as autofill or a script does: it sets the property
	 * (`checked`, `value`), then dispatches each of `events`, bubbling.
	 */
	setNative: (container: HTMLElement, events: readonly ("input" | "change")[]) => void;
	/** Whether the control's native input shows a value (it is checked, or holds text). */
	nativeFilled: (container: HTMLElement) => boolean;
};

/** The props the suite renders a field control's fixtures with. */
export type FieldControlFixtureProps = {
	root?: Record<string, unknown>;
	control?: Record<string, unknown>;
	mounted?: boolean;
};

/**
 * Focuses the control from a script. A Tab would start from wherever an earlier test's click left
 * the browser's focus starting point; a Tab away from the focused control is what blurs it.
 */
async function focusControl(control: Locator): Promise<void> {
	(control.element() as HTMLElement).focus();
	await expect.element(control).toHaveFocus();
}

/** A validator that fails while the control holds a value. */
const failWhenFilled = (value: unknown) => (value ? "error" : null);

/** Runs the field-control suite for the control `name` (`"Switch.Root"`). */
export function describeFieldControl(name: string, setup: () => FieldControlSetup): void {
	describe(`${name} field control`, () => {
		async function renderInField(props: FieldControlFixtureProps = {}) {
			const screen = await render(setup().inField, props);
			return {
				screen,
				root: screen.getByTestId("root"),
				control: screen.getByRole(setup().role),
				label: screen.getByTestId("label"),
				description: screen.getByTestId("description"),
				error: screen.getByTestId("error"),
			};
		}

		it("shows data-touched on every field part once it is focused and blurred", async () => {
			const { root, control, label, description, error } = await renderInField();
			await expect.element(root).not.toHaveAttribute("data-touched");
			await expect.element(control).not.toHaveAttribute("data-touched");
			await expect.element(label).not.toHaveAttribute("data-touched");
			await expect.element(description).not.toHaveAttribute("data-touched");
			expect(error.query()).toBe(null);

			await focusControl(control);
			await tabAway();

			await expect.element(root).toHaveAttribute("data-touched", "");
			await expect.element(control).toHaveAttribute("data-touched", "");
			await expect.element(label).toHaveAttribute("data-touched", "");
			await expect.element(description).toHaveAttribute("data-touched", "");
			expect(error.query()).toBe(null);
		});

		it("shows data-dirty on every field part while its value differs from the initial one", async () => {
			const { root, control, label, description } = await renderInField();
			await expect.element(root).not.toHaveAttribute("data-dirty");
			await expect.element(control).not.toHaveAttribute("data-dirty");
			await expect.element(label).not.toHaveAttribute("data-dirty");
			await expect.element(description).not.toHaveAttribute("data-dirty");

			await setup().fill(control);

			await expect.element(root).toHaveAttribute("data-dirty", "");
			await expect.element(control).toHaveAttribute("data-dirty", "");
			await expect.element(label).toHaveAttribute("data-dirty", "");
			await expect.element(description).toHaveAttribute("data-dirty", "");

			await setup().clear(control);

			await expect.element(root).not.toHaveAttribute("data-dirty");
			await expect.element(control).not.toHaveAttribute("data-dirty");
			await expect.element(label).not.toHaveAttribute("data-dirty");
			await expect.element(description).not.toHaveAttribute("data-dirty");
		});

		it("shows data-filled on every field part while it holds a value", async () => {
			const { root, control, label, description } = await renderInField();
			await expect.element(root).not.toHaveAttribute("data-filled");
			await expect.element(control).not.toHaveAttribute("data-filled");
			await expect.element(label).not.toHaveAttribute("data-filled");
			await expect.element(description).not.toHaveAttribute("data-filled");

			await setup().fill(control);

			await expect.element(root).toHaveAttribute("data-filled", "");
			await expect.element(control).toHaveAttribute("data-filled", "");
			await expect.element(label).toHaveAttribute("data-filled", "");
			await expect.element(description).toHaveAttribute("data-filled", "");

			await setup().clear(control);

			await expect.element(root).not.toHaveAttribute("data-filled");
			await expect.element(control).not.toHaveAttribute("data-filled");
			await expect.element(label).not.toHaveAttribute("data-filled");
			await expect.element(description).not.toHaveAttribute("data-filled");
		});

		it("shows data-focused on every field part while it is focused", async () => {
			const { root, control, label, description } = await renderInField();
			await expect.element(root).not.toHaveAttribute("data-focused");
			await expect.element(control).not.toHaveAttribute("data-focused");
			await expect.element(label).not.toHaveAttribute("data-focused");
			await expect.element(description).not.toHaveAttribute("data-focused");

			await focusControl(control);

			await expect.element(root).toHaveAttribute("data-focused", "");
			await expect.element(control).toHaveAttribute("data-focused", "");
			await expect.element(label).toHaveAttribute("data-focused", "");
			await expect.element(description).toHaveAttribute("data-focused", "");

			await tabAway();

			await expect.element(root).not.toHaveAttribute("data-focused");
			await expect.element(control).not.toHaveAttribute("data-focused");
			await expect.element(label).not.toHaveAttribute("data-focused");
			await expect.element(description).not.toHaveAttribute("data-focused");
		});

		it("shows no data-focused while it is disabled", async () => {
			const { root, control } = await renderInField({ control: { disabled: true } });

			// No input focuses a disabled control, so the event is dispatched: the control ignores it.
			dispatch(control, "focus");

			await expect.element(control).not.toHaveAttribute("data-focused");
			await expect.element(root).not.toHaveAttribute("data-focused");
		});

		describe("when focus leaves without a blur event", () => {
			it("loses data-focused once it becomes disabled", async () => {
				const { screen, root, control, label } = await renderInField();
				await focusControl(control);
				await expect.element(root).toHaveAttribute("data-focused", "");
				await expect.element(control).toHaveAttribute("data-focused", "");
				await expect.element(label).toHaveAttribute("data-focused", "");

				await screen.rerender({ control: { disabled: true } });

				await expect.element(root).not.toHaveAttribute("data-focused");
				await expect.element(control).not.toHaveAttribute("data-focused");
				await expect.element(label).not.toHaveAttribute("data-focused");
			});

			it("leaves the field without data-focused once it unmounts", async () => {
				const { screen, root, control, label } = await renderInField();
				await focusControl(control);
				await expect.element(root).toHaveAttribute("data-focused", "");

				await screen.rerender({ mounted: false });

				await expect.element(root).not.toHaveAttribute("data-focused");
				await expect.element(label).not.toHaveAttribute("data-focused");
			});
		});

		describe("validationMode", () => {
			it("validates on each change in onChange mode", async () => {
				const { screen, control } = await renderInField({
					root: { validationMode: "onChange", validate: failWhenFilled },
				});
				expect(screen.getByText("error").query()).toBe(null);
				await expect.element(control).not.toHaveAttribute("aria-invalid");

				await setup().fill(control);

				await expect.element(control).toHaveAttribute("data-invalid", "");
				await expect.element(control).toHaveAttribute("aria-invalid", "true");
			});

			it("validates once it is blurred in onBlur mode", async () => {
				const { screen, control } = await renderInField({
					root: { validationMode: "onBlur", validate: failWhenFilled },
				});
				expect(screen.getByText("error").query()).toBe(null);
				await expect.element(control).not.toHaveAttribute("aria-invalid");

				await focusControl(control);
				await setup().fill(control);
				await expect.element(control).not.toHaveAttribute("data-invalid");

				await tabAway();

				await expect.element(control).toHaveAttribute("data-invalid", "");
				await expect.element(control).toHaveAttribute("aria-invalid", "true");
			});

			it("validates on submit in onSubmit mode, then again on each change", async () => {
				const screen = await render(setup().inForm, { control: { required: true } });
				const control = screen.getByRole(setup().role);
				const error = screen.getByTestId("error");
				expect(error.query()).toBe(null);
				await expect.element(control).not.toHaveAttribute("aria-invalid");

				await userEvent.click(screen.getByRole("button", { name: "Submit" }));

				await expect.element(control).toHaveAttribute("aria-invalid", "true");
				expect(error.query()).not.toBe(null);

				await setup().fill(control);

				await expect.element(control).not.toHaveAttribute("aria-invalid");
				expect(error.query()).toBe(null);

				await setup().clear(control);

				await expect.element(control).toHaveAttribute("aria-invalid", "true");
				expect(error.query()).not.toBe(null);
			});
		});

		// No pointer or key reaches a control the way autofill or a script does: the input's property
		// is set and the events are dispatched.
		describe("a value set on its native input from outside", () => {
			it.each([[["input", "change"]], [["input"]], [["change"]]] as const)(
				"fills the field when announced with %j",
				async (events) => {
					const { screen, root, control } = await renderInField();

					setup().setNative(screen.container, events);

					await expect.element(root).toHaveAttribute("data-filled", "");
					await expect.element(root).toHaveAttribute("data-dirty", "");
					await expect.element(control).toHaveAttribute("data-filled", "");
				},
			);

			it("validates the value in onChange mode", async () => {
				const { screen, control } = await renderInField({
					root: { validationMode: "onChange", validate: failWhenFilled },
				});

				setup().setNative(screen.container, ["input", "change"]);

				await expect.element(control).toHaveAttribute("aria-invalid", "true");
			});

			it("is refused while the control is disabled, and the input shows its value again", async () => {
				const { screen, root } = await renderInField({ control: { disabled: true } });

				setup().setNative(screen.container, ["input", "change"]);

				await expect.poll(() => setup().nativeFilled(screen.container)).toBe(false);
				await expect.element(root).not.toHaveAttribute("data-filled");
				await expect.element(root).not.toHaveAttribute("data-dirty");
			});
		});

		it("is named by Field.Label through aria-labelledby", async () => {
			const { control, label } = await renderInField();

			await expect.element(control).toHaveAttribute("aria-labelledby", label.element().id);
			await expect.element(control).toHaveAccessibleName("Label");
		});

		it("is described by Field.Description after its own aria-describedby", async () => {
			const { screen, control, description } = await renderInField({
				control: { "aria-describedby": "external-description" },
			});
			const descriptionId = description.element().id;

			await expect
				.element(control)
				.toHaveAttribute("aria-describedby", `external-description ${descriptionId}`);
			// A checked control's hidden input is described by the field's messages only.
			const inputType = setup().hiddenInput;
			if (inputType) {
				expect(hiddenInput(screen.container, inputType)).toHaveAttribute(
					"aria-describedby",
					descriptionId,
				);
			}
		});
	});
}
