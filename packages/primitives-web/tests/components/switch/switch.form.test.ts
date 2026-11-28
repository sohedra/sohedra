// Switch in a form: the data a plain form submits from it, matched against a native checkbox,
// and in a Form with a Field, native validation, server errors and a reset.
import { describe, expect, it, vi } from "vitest";

import type { SwitchRootChangeEventDetails } from "#lib/components/switch/index.js";

import { createFormDataSpy, createRenderer, fireEvent, screen, waitFor } from "../../shim/index.js";
import SwitchInForm from "./fixtures/switch-in-form.svelte";
import SwitchInSohedraForm from "./fixtures/switch-in-sohedra-form.svelte";

describe("<Switch.Root />", () => {
	const { render } = createRenderer();

	describe("Form", () => {
		it("should include the switch value in form submission, matching native checkbox behavior", async () => {
			const submitSpy = createFormDataSpy("test-switch");

			const { user } = await render(SwitchInForm, {
				name: "test-switch",
				onFormSubmit: submitSpy,
			});

			const switchElement = screen.getByRole("switch");
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await user.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe(null);

			await user.click(switchElement);
			await user.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(2);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("on");
		});

		it("submits to an external form when `form` is provided", async () => {
			const submitSpy = createFormDataSpy("test-switch");

			const { user } = await render(SwitchInForm, {
				name: "test-switch",
				form: "external-form",
				onFormSubmit: submitSpy,
			});

			await user.click(screen.getByRole("switch"));
			await user.click(screen.getByRole("button", { name: "Submit" }));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("on");
		});

		it("submits uncheckedValue to an external form when off", async () => {
			const submitSpy = createFormDataSpy("test-switch");

			await render(SwitchInForm, {
				name: "test-switch",
				form: "external-form",
				uncheckedValue: "off",
				onFormSubmit: submitSpy,
			});

			fireEvent.click(screen.getByRole("button", { name: "Submit" }));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("off");
		});

		it("does not submit uncheckedValue when disabled", async () => {
			const submitSpy = createFormDataSpy("test-switch");

			const { user } = await render(SwitchInForm, {
				name: "test-switch",
				uncheckedValue: "off",
				disabled: true,
				onFormSubmit: submitSpy,
			});

			await user.click(screen.getByRole("button", { name: "Submit" }));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe(null);
		});

		// One form with both the native checkbox and the switch, read by name, compares the same
		// entries.
		it("matches native checkbox form submission behavior", async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => {
				const formData = new FormData(event.currentTarget as HTMLFormElement);
				return {
					native: { get: formData.get("native"), getAll: formData.getAll("native") },
					custom: { get: formData.get("custom"), getAll: formData.getAll("custom") },
				};
			});
			const { user } = await render(SwitchInForm, {
				name: "custom",
				nativeCheckbox: "native",
				onFormSubmit: submitSpy,
			});
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await user.click(submitButton);
			expect(submitSpy.mock.results.at(-1)?.value).toEqual({
				native: { get: null, getAll: [] },
				custom: { get: null, getAll: [] },
			});

			await user.click(screen.getByRole("checkbox"));
			await user.click(screen.getByRole("switch"));
			await user.click(submitButton);
			expect(submitSpy.mock.results.at(-1)?.value).toEqual({
				native: { get: "on", getAll: ["on"] },
				custom: { get: "on", getAll: ["on"] },
			});
		});

		it("should submit uncheckedValue when switch is off and uncheckedValue is specified", async () => {
			const submitSpy = createFormDataSpy("test-switch");

			const { user } = await render(SwitchInForm, {
				name: "test-switch",
				uncheckedValue: "off",
				onFormSubmit: submitSpy,
			});

			const switchElement = screen.getByRole("switch");
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await user.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("off");

			await user.click(switchElement);
			await user.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(2);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("on");

			await user.click(switchElement);
			await user.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(3);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("off");
		});

		it("should submit custom uncheckedValue when switch is off", async () => {
			const submitSpy = createFormDataSpy("test-switch");

			const { user } = await render(SwitchInForm, {
				name: "test-switch",
				uncheckedValue: "false",
				onFormSubmit: submitSpy,
			});

			const switchElement = screen.getByRole("switch");
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await user.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("false");

			await user.click(switchElement);
			await user.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(2);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("on");
		});

		it("submits custom value and uncheckedValue across an off/on/off cycle", async () => {
			const submitSpy = createFormDataSpy("test-switch");

			const { user } = await render(SwitchInForm, {
				name: "test-switch",
				value: "yes",
				uncheckedValue: "no",
				onFormSubmit: submitSpy,
			});

			const switchElement = screen.getByRole("switch");
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await user.click(submitButton);
			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("no");

			await user.click(switchElement);
			await user.click(submitButton);
			expect(submitSpy.mock.calls.length).toBe(2);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("yes");

			await user.click(switchElement);
			await user.click(submitButton);
			expect(submitSpy.mock.calls.length).toBe(3);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("no");
		});

		it("triggers native HTML validation on submit", async () => {
			const { user } = await render(SwitchInSohedraForm, {
				root: { name: "test" },
				control: { name: "switch", required: true },
				error: { match: "valueMissing" },
				errorText: "required",
			});
			const input = screen.getByRole<HTMLInputElement>("checkbox", { hidden: true });

			expect(screen.queryByTestId("error")).toBe(null);

			await user.click(screen.getByText("Submit"));

			expect(screen.getByTestId("error")).toHaveTextContent("required");
			expect(input.validity.valueMissing).toBe(true);
		});

		it("clears external errors on change", async () => {
			await render(SwitchInSohedraForm, { errors: { test: "test" }, root: { name: "test" } });

			const switchElement = screen.getByTestId("switch");

			expect(switchElement).toHaveAttribute("aria-invalid", "true");
			expect(screen.queryByTestId("error")).toHaveTextContent("test");

			fireEvent.click(switchElement);

			expect(switchElement).not.toHaveAttribute("aria-invalid");
			expect(screen.queryByTestId("error")).toBe(null);
		});

		// A native reset restores `defaultChecked` (off) without `onCheckedChange`, and leaves the
		// field's validity neutral.
		it("preserves Field validation props through canceled changes, submit, and reset", async () => {
			let cancelChanges = true;
			const submitSpy = vi.fn();
			const { user } = await render(SwitchInSohedraForm, {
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

			const switchElement = screen.getByRole("switch");
			const description = screen.getByTestId("description");
			expect(switchElement).toHaveAttribute(
				"aria-describedby",
				`external-description ${description.id}`,
			);

			await user.click(switchElement);
			expect(switchElement).toHaveAttribute("aria-checked", "false");

			await user.click(screen.getByRole("button", { name: "Submit" }));
			expect(submitSpy).not.toHaveBeenCalled();
			expect(switchElement).toHaveAttribute("aria-invalid", "true");
			expect(screen.getByTestId("error")).toHaveTextContent("required");

			cancelChanges = false;
			await user.click(switchElement);
			expect(switchElement).toHaveAttribute("aria-checked", "true");
			expect(switchElement).not.toHaveAttribute("aria-invalid");
			await user.click(screen.getByRole("button", { name: "Submit" }));
			expect(submitSpy).toHaveBeenCalledTimes(1);

			await user.click(screen.getByRole("button", { name: "Reset" }));
			// The store follows the reset a task later.
			await waitFor(() => expect(switchElement).toHaveAttribute("aria-checked", "false"));
			expect(switchElement).not.toHaveAttribute("aria-invalid");
			expect(screen.queryByTestId("error")).toBe(null);
			expect(switchElement).toHaveAttribute(
				"aria-describedby",
				`external-description ${description.id}`,
			);
		});
	});
});
