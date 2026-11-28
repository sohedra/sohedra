// Field.Root on its own: how the label follows the control, the disabled state, the state
// attributes every part shows, the dirty and touched props, and validate().
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { blur, byTestId, change, click, focus } from "./field-test-utils.js";
import FieldBoundFixture from "./fixtures/field-bound.svelte";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldSwapFixture from "./fixtures/field-swap.svelte";

describe("Field.Root", () => {
	const root = () => byTestId("root");
	const control = () => byTestId<HTMLInputElement>("control");

	const label = () => byTestId("label");
	const description = () => byTestId("description");

	it("updates label association when replacing one control with another", async () => {
		await render(FieldSwapFixture, {
			label: {},
			first: { id: "control-a" },
			second: { id: "control-b" },
		});

		expect(label()).toHaveAttribute("for", "control-a");

		click(page.getByRole("button", { name: "swap" }).element() as HTMLElement);

		await expect.element(page.getByTestId("label")).toHaveAttribute("for", "control-b");
	});

	it("drops a stale explicit id when an id-less control replaces the control that owned it", async () => {
		await render(FieldSwapFixture, { label: {}, first: { id: "control" }, second: {} });

		expect(label()).toHaveAttribute("for", "control");

		click(page.getByRole("button", { name: "swap" }).element() as HTMLElement);

		expect(control().id).not.toBe("control");
		expect(label()).toHaveAttribute("for", control().id);
	});

	it("updates label associations when the control id changes", async () => {
		const { rerender } = await render(FieldFixture, {
			label: {},
			control: { id: "control-a" },
		});

		expect(label()).toHaveAttribute("for", "control-a");

		await rerender({ control: { id: "control-b" } });

		await expect.element(page.getByTestId("label")).toHaveAttribute("for", "control-b");
	});

	it("falls back to a generated id when the control id is removed", async () => {
		const { rerender } = await render(FieldFixture, {
			label: {},
			control: { id: "control-a" },
		});

		expect(label()).toHaveAttribute("for", "control-a");
		expect(control()).toHaveAttribute("id", "control-a");

		await rerender({ control: {} });
		flushSync();

		const updatedId = control().id;
		expect(updatedId).not.toBe("");
		expect(updatedId).not.toBe("control-a");
		expect(label()).toHaveAttribute("for", updatedId);
	});

	describe("prop: disabled", () => {
		it("should add data-disabled style hook to all components", async () => {
			await render(FieldFixture, { root: { disabled: true }, label: {}, description: {} });

			expect(root()).toHaveAttribute("data-disabled", "");
			expect(control()).toHaveAttribute("data-disabled", "");
			expect(label()).toHaveAttribute("data-disabled", "");
			expect(description()).toHaveAttribute("data-disabled", "");
		});

		it("keeps an explicitly invalid field marked invalid while disabled", async () => {
			await render(FieldFixture, {
				root: { disabled: true, invalid: true },
				label: {},
				description: {},
			});

			expect(root()).toHaveAttribute("data-invalid", "");
			expect(control()).toHaveAttribute("data-invalid", "");
			expect(label()).toHaveAttribute("data-invalid", "");
			expect(description()).toHaveAttribute("data-invalid", "");

			// It does not participate in native constraint validation.
			expect(control()).not.toHaveAttribute("aria-invalid");
		});

		// The other half of the rule above: computed validity (native constraints and `validate`) is
		// suppressed while disabled.
		it("drops computed invalidity while disabled", async () => {
			const { component, rerender } = await render(FieldFixture, {
				root: { validate: () => "error" },
			});

			component.validate();
			flushSync();
			expect(root()).toHaveAttribute("data-invalid", "");
			expect(control()).toHaveAttribute("aria-invalid", "true");

			await rerender({ root: { validate: () => "error", disabled: true } });
			flushSync();

			expect(root()).not.toHaveAttribute("data-invalid");
			expect(root()).not.toHaveAttribute("data-valid");
			expect(control()).not.toHaveAttribute("aria-invalid");
		});
	});

	describe("style hooks", () => {
		describe("touched", () => {
			it("should apply [data-touched] style hook to all components when touched", async () => {
				await render(FieldFixture, { label: {}, description: {}, errors: [{}] });

				expect(root()).not.toHaveAttribute("data-touched");
				expect(control()).not.toHaveAttribute("data-touched");
				expect(label()).not.toHaveAttribute("data-touched");
				expect(description()).not.toHaveAttribute("data-touched");
				expect(page.getByTestId("error").query()).toBe(null);

				focus(control());
				blur(control());

				expect(root()).toHaveAttribute("data-touched", "");
				expect(control()).toHaveAttribute("data-touched", "");
				expect(label()).toHaveAttribute("data-touched", "");
				expect(description()).toHaveAttribute("data-touched", "");
				expect(page.getByTestId("error").query()).toBe(null);
			});
		});

		describe("dirty", () => {
			it("should apply [data-dirty] style hook to all components when dirty", async () => {
				await render(FieldFixture, { label: {}, description: {}, errors: [{}] });

				const parts = [root, control, label, description];
				for (const part of parts) {
					expect(part()).not.toHaveAttribute("data-dirty");
				}

				change(control(), "value");

				for (const part of parts) {
					expect(part()).toHaveAttribute("data-dirty", "");
				}

				change(control(), "");

				for (const part of parts) {
					expect(part()).not.toHaveAttribute("data-dirty");
				}
			});
		});

		describe("control remount", () => {
			it("keeps the original baseline when a controlled control remounts", async () => {
				await render(FieldBoundFixture, { initial: "a" });

				change(control(), "b");
				await expect.element(page.getByTestId("root")).toHaveAttribute("data-dirty", "");

				click(page.getByRole("button", { name: "toggle" }).element() as HTMLElement);
				click(page.getByRole("button", { name: "toggle" }).element() as HTMLElement);

				expect(root()).toHaveAttribute("data-dirty", "");

				change(control(), "a");
				await expect.element(page.getByTestId("root")).not.toHaveAttribute("data-dirty");
			});

			it("keeps the field baseline when the control is swapped", async () => {
				await render(FieldSwapFixture, {
					first: { defaultValue: "a" },
					second: { defaultValue: "x" },
				});

				click(page.getByRole("button", { name: "swap" }).element() as HTMLElement);

				change(control(), "y");
				await expect.element(page.getByTestId("root")).toHaveAttribute("data-dirty", "");

				// The baseline is still the field's original value, not the swapped-in control's default.
				change(control(), "a");
				await expect.element(page.getByTestId("root")).not.toHaveAttribute("data-dirty");
			});
		});

		describe("filled", () => {
			it("should apply [data-filled] style hook to all components when filled", async () => {
				await render(FieldFixture, { label: {}, description: {}, errors: [{}] });

				const parts = [root, control, label, description];
				for (const part of parts) {
					expect(part()).not.toHaveAttribute("data-filled");
				}

				change(control(), "value");

				for (const part of parts) {
					expect(part()).toHaveAttribute("data-filled", "");
				}

				change(control(), "");

				for (const part of parts) {
					expect(part()).not.toHaveAttribute("data-filled");
				}
			});

			it("changes [data-filled] when the value is changed externally", async () => {
				await render(FieldBoundFixture, { initial: "", setTo: "test" });

				await expect.element(page.getByTestId("control")).not.toHaveAttribute("data-filled", "");

				await userEvent.click(page.getByRole("button", { name: "set" }));
				await expect.element(page.getByTestId("control")).toHaveAttribute("data-filled", "");

				await userEvent.click(page.getByRole("button", { name: "clear" }));
				await expect.element(page.getByTestId("control")).not.toHaveAttribute("data-filled", "");
			});
		});

		describe("focused", () => {
			it("should apply [data-focused] style hook to all components when focused", async () => {
				await render(FieldFixture, { label: {}, description: {}, errors: [{}] });

				const parts = [root, control, label, description];
				for (const part of parts) {
					expect(part()).not.toHaveAttribute("data-focused");
				}

				focus(control());

				for (const part of parts) {
					expect(part()).toHaveAttribute("data-focused", "");
				}

				blur(control());

				for (const part of parts) {
					expect(part()).not.toHaveAttribute("data-focused");
				}
			});
		});
	});

	describe("defaultValue behavior", () => {
		it("should not reset to defaultValue when input value is programmatically changed and then focused", async () => {
			await render(FieldFixture, { control: { defaultValue: "foo" } });

			const input = control();

			expect(input.value).toBe("foo");

			input.value = "";

			expect(input.value).toBe("");

			focus(input);

			expect(input.value).toBe("");
		});

		it("should not reset to defaultValue when input value is programmatically changed to non-empty value and then focused", async () => {
			await render(FieldFixture, { control: { defaultValue: "foo" } });

			const input = control();

			expect(input.value).toBe("foo");

			input.value = "abc";

			expect(input.value).toBe("abc");

			focus(input);

			expect(input.value).toBe("abc");
		});
	});

	describe("prop: dirty", () => {
		it("controls the dirty state", async () => {
			await render(FieldFixture, {
				root: { dirty: true },
				label: {},
				description: {},
				errors: [{}],
			});

			for (const part of ["root", "control", "label", "description"]) {
				expect(byTestId(part)).toHaveAttribute("data-dirty");
			}
		});

		it("uses the controlled dirty state for required validation", async () => {
			await render(FieldFixture, {
				root: { dirty: true, validationMode: "onBlur" },
				control: { required: true },
				errors: [{}],
			});

			focus(control());
			blur(control());

			expect(control()).toHaveAttribute("aria-invalid", "true");
			expect(page.getByTestId("error").query()).not.toBe(null);
		});

		it("keeps the marked-dirty state when the dirty prop is removed before validation", async () => {
			const { rerender } = await render(FieldFixture, {
				root: { dirty: true, validationMode: "onBlur" },
				control: { required: true },
				errors: [{}],
			});

			await rerender({ root: { validationMode: "onBlur" } });

			focus(control());
			blur(control());

			expect(control()).toHaveAttribute("aria-invalid", "true");
			expect(page.getByTestId("error").query()).not.toBe(null);
		});

		it("keeps the last dirty prop value when the prop is removed", async () => {
			const { rerender } = await render(FieldFixture, {
				root: { dirty: true, validationMode: "onBlur" },
				control: { required: true },
				errors: [{}],
			});

			focus(control());
			blur(control());

			expect(control()).toHaveAttribute("aria-invalid", "true");

			await rerender({ root: { dirty: false, validationMode: "onBlur" } });
			await rerender({ root: { validationMode: "onBlur" } });

			focus(control());
			blur(control());

			expect(control()).not.toHaveAttribute("aria-invalid");
			expect(page.getByTestId("error").query()).toBe(null);
		});

		it("does not update controlled dirty state from user input", async () => {
			await render(FieldFixture, { root: { dirty: false } });

			change(control(), "changed");

			expect(root()).not.toHaveAttribute("data-dirty");
		});
	});

	describe("prop: touched", () => {
		it("controls the touched state", async () => {
			await render(FieldFixture, {
				root: { touched: true },
				label: {},
				description: {},
				errors: [{}],
			});

			for (const part of ["root", "control", "label", "description"]) {
				expect(byTestId(part)).toHaveAttribute("data-touched");
			}
		});

		it("does not update controlled touched state on blur", async () => {
			await render(FieldFixture, { root: { touched: false } });

			focus(control());
			blur(control());

			expect(root()).not.toHaveAttribute("data-touched");
		});
	});

	// The `validate()` export, reached with `bind:this`.
	describe("validate()", () => {
		it("validates the field when the `validate` method is called", async () => {
			const { component } = await render(FieldFixture, {
				root: { name: "username" },
				control: { defaultValue: "", required: true },
				errors: [{}],
			});

			expect(page.getByTestId("error").query()).toBe(null);

			component.validate();
			flushSync();

			expect(page.getByTestId("error").query()).not.toBe(null);
		});

		it("validates a logical field without a mounted control", async () => {
			const { component } = await render(FieldFixture, {
				root: { validate: () => "Logical field error" },
				mounted: false,
				errors: [{}],
			});

			component.validate();
			flushSync();

			await expect.element(page.getByText("Logical field error")).toBeVisible();
		});

		it("validates the current control value when the `validate` method is called", async () => {
			const validate = vi.fn((value: unknown) => (value === "valid" ? null : "error"));

			const { component } = await render(FieldFixture, { root: { validate }, errors: [{}] });

			change(control(), "valid");
			component.validate();
			flushSync();

			expect(validate.mock.lastCall?.[0]).toBe("valid");
			expect(page.getByTestId("error").query()).toBe(null);
		});
	});
});
