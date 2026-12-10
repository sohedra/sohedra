// Field.Validity: the validity data its `children` snippet receives in each validation mode, as the
// demo's report hands it to the test, and how a change revalidates it after a stale custom error
// or a bad number.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { tabAway } from "../../kit/kit-keyboard.js";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldInForm from "./fixtures/field-in-form.svelte";

describe("Field.Validity", () => {
	it.each([{ validationMode: "onBlur" as const }, { validationMode: "onSubmit" as const }])(
		"shows valueMissing right after a stale custom error in $validationMode mode",
		async ({ validationMode }) => {
			const handleValidity = vi.fn();
			const validate = vi.fn(() => "custom error");
			const screen = await render(FieldInForm, {
				root: { validationMode, validate },
				control: { required: true },
				errors: [{ match: "valueMissing", text: "Required" }],
				onValidity: handleValidity,
			});
			const input = screen.getByRole("textbox");
			const establishInvalidState = async () => {
				if (validationMode === "onBlur") {
					await tabAway();
				} else {
					await userEvent.click(screen.getByRole("button", { name: "Submit" }));
				}
			};

			await userEvent.click(input);
			await userEvent.fill(input, "invalid");
			await establishInvalidState();

			await expect.poll(() => validate).toHaveBeenCalledTimes(1);
			expect(handleValidity.mock.lastCall?.[0].value).toBe("invalid");
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);

			await userEvent.clear(input);

			await expect.element(screen.getByText("Required")).toBeVisible();
			expect(handleValidity.mock.lastCall?.[0].value).toBe("");
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(
				validationMode === "onSubmit",
			);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
			expect(validate).toHaveBeenCalledTimes(validationMode === "onBlur" ? 1 : 2);

			await establishInvalidState();

			await expect.element(screen.getByText("Required")).toBeVisible();
			expect(handleValidity.mock.lastCall?.[0].value).toBe("");
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(
				validationMode === "onSubmit",
			);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
		},
	);

	it("holds badInput back while a change revalidates a required field", async () => {
		// Real browser input is needed: typing `e` into a number input only sets `badInput` when the
		// browser handles the keystroke, which a dispatched event does not emulate.
		const handleValidity = vi.fn();
		const screen = await render(FieldDemo, {
			root: { validationMode: "onBlur", validate: () => "custom error" },
			control: { type: "number", required: true },
			errors: [
				{ testid: "required", match: "valueMissing", text: "Required" },
				{ testid: "bad-input", match: "badInput", text: "Invalid number" },
			],
			onValidity: handleValidity,
		});
		const input = screen.getByRole("spinbutton");
		const element = input.element() as HTMLInputElement;

		await userEvent.type(input, "1");
		await tabAway();

		await expect.poll(() => handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
		expect(handleValidity.mock.lastCall?.[0].value).toBe("1");

		// `ControlOrMeta`: select-all is Meta+A on macOS.
		await userEvent.type(input, "{ControlOrMeta>}a{/ControlOrMeta}e");

		await expect.poll(() => element.validity.badInput).toBe(true);
		expect(element.validity.valueMissing).toBe(true);
		expect(handleValidity.mock.lastCall?.[0].value).toBe("1");
		expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
		expect(handleValidity.mock.lastCall?.[0].validity.badInput).toBe(false);
		expect(screen.getByText("Required").query()).toBe(null);
		expect(screen.getByText("Invalid number").query()).toBe(null);
	});

	describe("in onSubmit mode", () => {
		it("hands over the validity data from the first submit on", async () => {
			const handleValidity = vi.fn();
			const screen = await render(FieldInForm, {
				control: { required: true },
				onValidity: handleValidity,
			});
			const input = screen.getByRole("textbox");

			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(null);

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			await expect.poll(() => handleValidity.mock.lastCall?.[0].validity.valid).toBe(false);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
			expect(handleValidity.mock.lastCall?.[0]).toHaveProperty("transitionStatus");

			await userEvent.fill(input, "test");

			await expect.poll(() => handleValidity.mock.lastCall?.[0].value).toBe("test");
			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
		});
	});

	describe("in onBlur mode", () => {
		it("hands over the validity data once the control is blurred", async () => {
			const handleValidity = vi.fn();
			const screen = await render(FieldDemo, {
				root: { validationMode: "onBlur" },
				control: { required: true },
				onValidity: handleValidity,
			});
			const input = screen.getByRole("textbox");

			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(null);

			await userEvent.click(input);
			await userEvent.fill(input, "test");
			await tabAway();

			await expect.poll(() => handleValidity.mock.lastCall?.[0].validity.valid).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].value).toBe("test");
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
		});

		it("hands over the error a validator returns as a string", async () => {
			const handleValidity = vi.fn();
			const screen = await render(FieldDemo, {
				root: { validationMode: "onBlur", validate: () => "error" },
				onValidity: handleValidity,
			});

			await userEvent.click(screen.getByRole("textbox"));
			await tabAway();

			await expect.poll(() => handleValidity.mock.lastCall?.[0].error).toBe("error");
			expect(handleValidity.mock.lastCall?.[0].errors).toEqual(["error"]);
		});

		it("hands over the errors a validator returns as an array of strings", async () => {
			const handleValidity = vi.fn();
			const screen = await render(FieldDemo, {
				root: { validationMode: "onBlur", validate: () => ["1", "2"] },
				onValidity: handleValidity,
			});

			await userEvent.click(screen.getByRole("textbox"));
			await tabAway();

			await expect.poll(() => handleValidity.mock.lastCall?.[0].error).toBe("1");
			expect(handleValidity.mock.lastCall?.[0].errors).toEqual(["1", "2"]);
		});
	});
});
