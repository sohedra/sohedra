// Switch.Root in a Field, beyond the field-control suite: what it takes from Field.Root, its
// data-filled and validation as its value changes, how Field.Label names and presses it, and its
// Field in a Form on submit and reset.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import type { SwitchRootChangeEventDetails } from "#lib/components/switch/index.js";

import { hiddenInput } from "../../kit/kit-form.js";
import SwitchFieldBound from "./fixtures/switch-field-bound.svelte";
import SwitchFieldRemount from "./fixtures/switch-field-remount.svelte";
import SwitchInField from "./fixtures/switch-in-field.svelte";
import SwitchInSohedraForm from "./fixtures/switch-in-sohedra-form.svelte";
import SwitchRootInLabel from "./fixtures/switch-root-in-label.svelte";

/**
 * Clicks a label that wraps the switch at the end of its text: a click on the label alone can land
 * on the switch.
 */
function clickLabelText(label: Locator) {
	const box = label.element().getBoundingClientRect();
	return userEvent.click(label, { position: { x: box.width - 4, y: box.height / 2 } });
}

describe("Switch.Root", () => {
	describe("in a Field", () => {
		it("is disabled by Field.Root", async () => {
			const screen = await render(SwitchInField, { root: { disabled: true } });

			await expect.element(screen.getByRole("switch")).toHaveAttribute("data-disabled");
		});

		it("takes its name from Field.Root", async () => {
			const screen = await render(SwitchInField, { root: { name: "field-switch" } });

			expect(hiddenInput(screen.container)).toHaveAttribute("name", "field-switch");
		});

		it("loses data-filled when it is pressed off after starting on", async () => {
			const screen = await render(SwitchInField, { control: { defaultChecked: true } });
			const root = screen.getByRole("switch");

			await expect.element(root).toHaveAttribute("data-filled");

			await userEvent.click(root);

			await expect.element(root).not.toHaveAttribute("data-filled", "");
		});

		it("clears data-filled when a controlled switch remounts unchecked", async () => {
			const screen = await render(SwitchFieldRemount);
			const root = screen.getByTestId("root");

			await expect.element(root).toHaveAttribute("data-filled", "");

			await userEvent.click(screen.getByRole("button", { name: "clear" }));

			await expect.element(root).not.toHaveAttribute("data-filled");
		});

		it("validates once when the user changes it", async () => {
			const validate = vi.fn();
			const screen = await render(SwitchInField, {
				root: { validationMode: "onChange", validate },
			});

			await userEvent.click(screen.getByRole("switch"));

			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe(true);
		});

		it("validates again when its bound value changes from outside", async () => {
			const validateSpy = vi.fn((value: unknown) => ((value as boolean) ? "error" : null));
			const screen = await render(SwitchFieldBound, {
				root: { validationMode: "onChange", validate: validateSpy, name: "newsletters" },
			});
			const root = screen.getByRole("switch");

			await expect.element(root).not.toHaveAttribute("aria-invalid");
			const initialCallCount = validateSpy.mock.calls.length;

			await userEvent.click(screen.getByRole("button", { name: "Toggle externally" }));

			await expect.element(root).toHaveAttribute("aria-invalid", "true");
			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			expect(validateSpy.mock.lastCall?.[0]).toBe(true);
		});
	});

	describe("with Field.Label", () => {
		it("is named by a wrapping label, which points its for at the hidden input", async () => {
			const screen = await render(SwitchInField, { label: "wrapping", labelText: "Wi-Fi network" });
			const label = screen.getByTestId("label").element();
			const root = screen.getByRole("switch");

			expect(label.getAttribute("for")).not.toBe(null);
			expect(label.getAttribute("for")).toBe(hiddenInput(screen.container).getAttribute("id"));
			expect(root.element().getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));
			await expect.element(root).toHaveAttribute("aria-checked", "false");

			await clickLabelText(screen.getByTestId("label"));
			await expect.element(root).toHaveAttribute("aria-checked", "true");
		});

		it("is named by a sibling label, which points its for at the hidden input", async () => {
			const screen = await render(SwitchInField, { label: "sibling" });
			const label = screen.getByTestId("label").element();
			const root = screen.getByRole("switch");

			expect(label.getAttribute("for")).not.toBe(null);
			expect(label.getAttribute("for")).toBe(hiddenInput(screen.container).getAttribute("id"));
			expect(root.element().getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));
			await expect.element(root).toHaveAttribute("aria-checked", "false");

			await userEvent.click(screen.getByTestId("label"));
			await expect.element(root).toHaveAttribute("aria-checked", "true");
		});

		it("keeps the generated input id the label points at when its id is undefined", async () => {
			const screen = await render(SwitchInField, { label: "sibling", control: { id: undefined } });

			const inputId = hiddenInput(screen.container).getAttribute("id");
			expect(inputId).toBeTruthy();
			await expect.element(screen.getByTestId("label")).toHaveAttribute("for", inputId);
		});

		it("is named by a sibling label when it renders a non-native button", async () => {
			const screen = await render(SwitchInField, {
				label: "sibling",
				labelText: "OK",
				renderSpan: true,
				control: { nativeButton: false },
			});
			const label = screen.getByTestId("label").element();

			expect(label.getAttribute("for")).not.toBe(null);
			expect(hiddenInput(screen.container).getAttribute("id")).toBe(label.getAttribute("for"));
			expect(screen.getByRole("switch").element().getAttribute("aria-labelledby")).toBe(
				label.getAttribute("id"),
			);
		});

		it("is named by a non-native label, which does not press it", async () => {
			const screen = await render(SwitchInField, { label: "non-native" });
			const label = screen.getByTestId("label").element();
			const root = screen.getByRole("switch");

			expect(label.getAttribute("for")).toBe(null);
			expect(label.getAttribute("id")).not.toBe(null);
			expect(root.element().getAttribute("aria-labelledby")).toBe(label.getAttribute("id"));
			await expect.element(root).toHaveAttribute("aria-checked", "false");

			// A non-native label can't press a switch that isn't a native button.
			await clickLabelText(screen.getByTestId("label"));
			await expect.element(root).not.toHaveAttribute("aria-checked", "true");
		});

		it("prefers aria-label over a native label and over Field.Label", async () => {
			const native = await render(SwitchRootInLabel, { "aria-label": "Wi-Fi", text: "Wi-Fi" });
			const field = await render(SwitchInField, {
				label: "wrapping",
				labelText: "Bluetooth",
				control: { "aria-label": "Bluetooth" },
			});
			const nativeLabelled = native.locator.getByRole("switch");
			const fieldLabelled = field.locator.getByRole("switch");

			await expect.element(nativeLabelled).not.toHaveAttribute("aria-labelledby");
			await expect.element(nativeLabelled).toHaveAccessibleName("Wi-Fi");
			await expect.element(fieldLabelled).not.toHaveAttribute("aria-labelledby");
			await expect.element(fieldLabelled).toHaveAccessibleName("Bluetooth");
		});
	});

	describe("in a Field in a Form", () => {
		it("runs native validation on submit", async () => {
			const screen = await render(SwitchInSohedraForm, {
				root: { name: "test" },
				control: { name: "switch", required: true },
				error: { match: "valueMissing" },
				errorText: "required",
			});
			const error = screen.getByTestId("error");

			expect(error.query()).toBe(null);

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			await expect.element(error).toHaveTextContent("required");
			expect(hiddenInput(screen.container).validity.valueMissing).toBe(true);
		});

		it("clears the Form's error for its field once it changes", async () => {
			const screen = await render(SwitchInSohedraForm, {
				errors: { test: "test" },
				root: { name: "test" },
			});
			const root = screen.getByRole("switch");
			const error = screen.getByTestId("error");

			await expect.element(root).toHaveAttribute("aria-invalid", "true");
			await expect.element(error).toHaveTextContent("test");

			await userEvent.click(root);

			await expect.element(root).not.toHaveAttribute("aria-invalid");
			expect(error.query()).toBe(null);
		});

		// A native reset restores `defaultChecked` (off) without `onCheckedChange`, and leaves the
		// field's validity neutral.
		it("keeps its Field's validation through cancelled changes, a submit and a reset", async () => {
			let cancelChanges = true;
			const submitSpy = vi.fn();
			const screen = await render(SwitchInSohedraForm, {
				onSubmit: submitSpy,
				root: { name: "notifications" },
				control: {
					required: true,
					"aria-describedby": "external-description",
					onCheckedChange: (_checked: boolean, details: SwitchRootChangeEventDetails) => {
						if (cancelChanges) {
							details.cancel();
						}
					},
				},
				description: true,
				error: { match: "valueMissing" },
				errorText: "required",
			});
			const root = screen.getByRole("switch");
			const description = screen.getByTestId("description").element();
			const submit = screen.getByRole("button", { name: "Submit" });
			await expect
				.element(root)
				.toHaveAttribute("aria-describedby", `external-description ${description.id}`);

			await userEvent.click(root);
			await expect.element(root).toHaveAttribute("aria-checked", "false");

			await userEvent.click(submit);
			await expect.element(root).toHaveAttribute("aria-invalid", "true");
			expect(submitSpy).not.toHaveBeenCalled();
			await expect.element(screen.getByTestId("error")).toHaveTextContent("required");

			cancelChanges = false;
			await userEvent.click(root);
			await expect.element(root).toHaveAttribute("aria-checked", "true");
			await expect.element(root).not.toHaveAttribute("aria-invalid");
			await userEvent.click(submit);
			expect(submitSpy).toHaveBeenCalledTimes(1);

			await userEvent.click(screen.getByRole("button", { name: "Reset" }));
			// The store follows the reset a task later.
			await expect.element(root).toHaveAttribute("aria-checked", "false");
			await expect.element(root).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("error").query()).toBe(null);
			await expect
				.element(root)
				.toHaveAttribute("aria-describedby", `external-description ${description.id}`);
		});
	});
});
