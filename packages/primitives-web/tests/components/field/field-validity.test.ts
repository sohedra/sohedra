// Field.Validity: the validity data its `children` snippet receives, reported through
// fixtures/field-validity-report.svelte, in each validation mode.
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { act, createRenderer, screen } from "../../shim/index.js";
import { blur, change, click, focus } from "./field-test-utils.js";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldInSohedraForm from "./fixtures/field-in-sohedra-form.svelte";

describe("<Field.Validity />", () => {
	const { render } = createRenderer();

	const textbox = () => screen.getByRole<HTMLInputElement>("textbox");
	const submit = () => click(screen.getByText("submit"));

	it.each([{ validationMode: "onBlur" as const }, { validationMode: "onSubmit" as const }])(
		"surfaces valueMissing immediately after a stale custom error in $validationMode mode",
		async ({ validationMode }) => {
			const handleValidity = vi.fn();
			const validate = vi.fn(() => "custom error");

			await render(FieldInSohedraForm, {
				root: { validationMode, validate },
				control: { required: true },
				errors: [{ match: "valueMissing", text: "Required" }],
				onValidity: handleValidity,
			});

			const input = textbox();
			const establishInvalidState = () => {
				if (validationMode === "onBlur") {
					blur(input);
				} else {
					submit();
				}
			};

			focus(input);
			change(input, "invalid");
			establishInvalidState();

			expect(handleValidity.mock.lastCall?.[0].value).toBe("invalid");
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
			expect(validate).toHaveBeenCalledTimes(1);

			focus(input);
			change(input, "");

			expect(handleValidity.mock.lastCall?.[0].value).toBe("");
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(
				validationMode === "onSubmit",
			);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
			expect(screen.getByText("Required")).toBeVisible();
			expect(validate).toHaveBeenCalledTimes(validationMode === "onBlur" ? 1 : 2);

			if (validationMode === "onBlur") {
				blur(input);
			} else {
				submit();
			}

			expect(handleValidity.mock.lastCall?.[0].value).toBe("");
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(
				validationMode === "onSubmit",
			);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
			expect(screen.getByText("Required")).toBeVisible();
		},
	);

	it("defers badInput during required change revalidation", async () => {
		// Real browser input is needed: typing `e` into a number input only sets `badInput` when the
		// browser handles the keystroke, which @testing-library/user-event does not emulate.
		const handleValidity = vi.fn();

		await render(FieldFixture, {
			root: { validationMode: "onBlur", validate: () => "custom error" },
			control: { type: "number", required: true },
			errors: [
				{ testid: "required", match: "valueMissing", text: "Required" },
				{ testid: "bad-input", match: "badInput", text: "Invalid number" },
			],
			onValidity: handleValidity,
		});

		const input = screen.getByRole<HTMLInputElement>("spinbutton");

		await act(() => userEvent.type(input, "1[Tab]"));

		expect(handleValidity.mock.lastCall?.[0].value).toBe("1");
		expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);

		// `ControlOrMeta`: select-all is Meta+A on macOS.
		await act(() => userEvent.type(input, "{ControlOrMeta>}a{/ControlOrMeta}e"));

		expect(input.validity.valueMissing).toBe(true);
		expect(input.validity.badInput).toBe(true);
		expect(handleValidity.mock.lastCall?.[0].value).toBe("1");
		expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
		expect(handleValidity.mock.lastCall?.[0].validity.badInput).toBe(false);
		expect(screen.queryByText("Required")).toBe(null);
		expect(screen.queryByText("Invalid number")).toBe(null);
	});

	describe("validationMode=onSubmit", () => {
		it("should pass validity data", async () => {
			const handleValidity = vi.fn();

			await render(FieldInSohedraForm, {
				control: { required: true },
				onValidity: handleValidity,
			});

			const input = textbox();

			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(null);

			submit();

			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(false);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(true);
			expect(handleValidity.mock.lastCall?.[0]).toHaveProperty("transitionStatus");

			focus(input);
			change(input, "test");

			expect(handleValidity.mock.lastCall?.[0].value).toBe("test");
			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
		});
	});

	describe("validationMode=onBlur", () => {
		it("should pass validity data", async () => {
			const handleValidity = vi.fn();

			await render(FieldFixture, {
				root: { validationMode: "onBlur" },
				control: { required: true },
				onValidity: handleValidity,
			});

			const input = textbox();

			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(null);

			focus(input);
			change(input, "test");
			blur(input);

			expect(handleValidity.mock.lastCall?.[0].value).toBe("test");
			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].validity.valueMissing).toBe(false);
		});

		it("should correctly pass errors when validate function returns a string", async () => {
			const handleValidity = vi.fn();

			await render(FieldFixture, {
				root: { validationMode: "onBlur", validate: () => "error" },
				onValidity: handleValidity,
			});

			const input = textbox();

			focus(input);
			blur(input);

			expect(handleValidity.mock.lastCall?.[0].error).toBe("error");
			expect(handleValidity.mock.lastCall?.[0].errors).toEqual(["error"]);
		});

		it("should correctly pass errors when validate function returns an array of strings", async () => {
			const handleValidity = vi.fn();

			await render(FieldFixture, {
				root: { validationMode: "onBlur", validate: () => ["1", "2"] },
				onValidity: handleValidity,
			});

			const input = textbox();

			focus(input);
			blur(input);

			expect(handleValidity.mock.lastCall?.[0].error).toBe("1");
			expect(handleValidity.mock.lastCall?.[0].errors).toEqual(["1", "2"]);
		});
	});
});
