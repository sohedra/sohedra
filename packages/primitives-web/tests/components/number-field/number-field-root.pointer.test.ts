// NumberField.Root's step props under the pointer: the step a stepper press takes, the large and
// small steps a held Shift or Alt choose, and the presses a disabled or read-only field refuses.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { holdKey } from "../../kit/kit-keyboard.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

/** Renders the demo and returns its input and steppers. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, props);
	return {
		screen,
		input: screen.getByRole("textbox"),
		increase: screen.getByRole("button", { name: "Increase" }),
		decrease: screen.getByRole("button", { name: "Decrease" }),
	};
}

describe("NumberField.Root", () => {
	describe("prop: step", () => {
		it("defaults to 1", async () => {
			const { input, increase } = await setup({ defaultValue: 5 });
			await userEvent.click(increase);
			await expect.element(input).toHaveValue("6");
		});

		it("increments by `step`", async () => {
			const { input, increase } = await setup({ defaultValue: 4, step: 2 });
			await userEvent.click(increase);
			await expect.element(input).toHaveValue("6");
		});

		it("snaps an increment to the nearest multiple of `step`", async () => {
			const { input, increase } = await setup({ defaultValue: 5, step: 2, snapOnStep: true });
			await userEvent.click(increase);
			await expect.element(input).toHaveValue("6");
		});

		it("decrements by `step`", async () => {
			const { input, decrease } = await setup({ defaultValue: 6, step: 2 });
			await userEvent.click(decrease);
			await expect.element(input).toHaveValue("4");
		});

		it("snaps a decrement to the nearest multiple of `step`", async () => {
			const { input, decrease } = await setup({ defaultValue: 5, step: 2, snapOnStep: true });
			await userEvent.click(decrease);
			await expect.element(input).toHaveValue("4");
		});

		it("advances by a step finer than 3 fraction digits", async () => {
			const onValueChange = vi.fn();
			const { input, increase } = await setup({ value: 0, step: 0.0001, onValueChange });

			// A step smaller than the old 3-digit default used to round back to 0, making this a no-op.
			await userEvent.click(increase);
			expect(onValueChange.mock.lastCall?.[0]).toBe(0.0001);
			await expect.element(input).toHaveValue("0");

			await userEvent.click(increase);
			expect(onValueChange.mock.lastCall?.[0]).toBe(0.0002);
			await expect.element(input).toHaveValue("0");
		});

		it("cleans the binary floating point noise a step adds", async () => {
			const onValueChange = vi.fn();
			const { increase } = await setup({ defaultValue: 0.7, step: 0.1, onValueChange });

			await userEvent.click(increase);

			// 0.7 + 0.1 === 0.7999999999999999 in binary floating point.
			expect(onValueChange.mock.lastCall?.[0]).toBe(0.8);
		});

		it("keeps large fractional values that the cleanup would round too coarsely", async () => {
			const onValueChange = vi.fn();
			const { increase } = await setup({ value: 100000000000000.1, step: 0.1, onValueChange });

			await userEvent.click(increase);

			// 100000000000000.1 + 0.1 === 100000000000000.19 in binary floating point.
			expect(onValueChange.mock.lastCall?.[0]).toBe(100000000000000.2);
		});
	});

	describe("prop: largeStep", () => {
		it("increments by the default `largeStep` of 10 while Shift is held", async () => {
			const { input, increase } = await setup({ defaultValue: 5 });
			const shift = await holdKey("Shift");
			await userEvent.click(increase);
			await shift.release();
			await expect.element(input).toHaveValue("15");
		});

		it("decrements by the default `largeStep` of 10 while Shift is held", async () => {
			const { input, decrease } = await setup({ defaultValue: 6 });
			const shift = await holdKey("Shift");
			await userEvent.click(decrease);
			await shift.release();
			await expect.element(input).toHaveValue("-4");
		});

		it("uses an explicit `largeStep` while Shift is held", async () => {
			const { input, increase } = await setup({ defaultValue: 5, largeStep: 5 });
			const shift = await holdKey("Shift");
			await userEvent.click(increase);
			await shift.release();
			await expect.element(input).toHaveValue("10");
		});

		it("uses `largeStep` for each press while Shift stays held", async () => {
			const { input, increase } = await setup({ defaultValue: 5, largeStep: 5 });
			const shift = await holdKey("Shift");
			await userEvent.click(increase);
			await expect.element(input).toHaveValue("10");
			await userEvent.click(increase);
			await shift.release();
			await expect.element(input).toHaveValue("15");
		});
	});

	describe("prop: smallStep", () => {
		it("increments by the default `smallStep` of 0.1 while Alt is held", async () => {
			const { input, increase } = await setup({ defaultValue: 5 });
			const alt = await holdKey("Alt");
			await userEvent.click(increase);
			await alt.release();
			await expect.element(input).toHaveValue((5.1).toLocaleString());
		});

		it("decrements by the default `smallStep` of 0.1 while Alt is held", async () => {
			const { input, decrease } = await setup({ defaultValue: 6 });
			const alt = await holdKey("Alt");
			await userEvent.click(decrease);
			await alt.release();
			await expect.element(input).toHaveValue((5.9).toLocaleString());
		});

		it("uses an explicit `smallStep` while Alt is held", async () => {
			const { input, increase } = await setup({ defaultValue: 5, smallStep: 0.5 });
			const alt = await holdKey("Alt");
			await userEvent.click(increase);
			await alt.release();
			await expect.element(input).toHaveValue((5.5).toLocaleString());
		});

		it("stops using `smallStep` once Alt is released", async () => {
			const { input, increase } = await setup({ defaultValue: 5, smallStep: 0.5 });
			const alt = await holdKey("Alt");
			await userEvent.click(increase);
			await expect.element(input).toHaveValue((5.5).toLocaleString());
			await alt.release();
			await userEvent.click(increase);
			await expect.element(input).toHaveValue((6.5).toLocaleString());
		});
	});
});

describe.each([
	{ name: "NumberField.Increment", increment: true, label: "Increase" },
	{ name: "NumberField.Decrement", increment: false, label: "Decrease" },
])("$name", ({ increment, label }) => {
	/** The demo with only this stepper, starting at 0. */
	async function setupStepper(props: Record<string, unknown> = {}) {
		const screen = await render(NumberFieldDemo, {
			defaultValue: 0,
			withIncrement: increment,
			withDecrement: !increment,
			...props,
		});
		return {
			input: screen.getByRole("textbox"),
			button: screen.getByRole("button", { name: label }),
		};
	}

	// A disabled or read-only stepper is disabled, so its clicks skip the wait for it to be
	// enabled.
	describe("while disabled or read-only", () => {
		it("doesn't step while read-only", async () => {
			const { input, button } = await setupStepper({ defaultValue: undefined, readOnly: true });

			await userEvent.click(button, { force: true });
			await expect.element(input).toHaveValue("");
		});

		it("doesn't step while the root is disabled", async () => {
			const handleValueChange = vi.fn();
			const { input, button } = await setupStepper({
				defaultValue: undefined,
				disabled: true,
				onValueChange: handleValueChange,
			});

			await userEvent.click(button, { force: true });
			await expect.element(input).toHaveValue("");
			expect(handleValueChange.mock.calls.length).toBe(0);
		});

		it("doesn't step while the button is disabled", async () => {
			const handleValueChange = vi.fn();
			const stepperProps = { disabled: true };
			const { input, button } = await setupStepper({
				onValueChange: handleValueChange,
				incrementProps: stepperProps,
				decrementProps: stepperProps,
			});
			await expect.element(button).toHaveAttribute("disabled");
			await expect.element(input).toHaveValue("0");

			await userEvent.click(button, { force: true });
			expect(handleValueChange.mock.calls.length).toBe(0);
			await expect.element(input).toHaveValue("0");
		});

		it.each([
			{ scenario: "root is disabled", rootDisabled: true, buttonDisabled: false },
			{ scenario: "button is disabled", rootDisabled: false, buttonDisabled: true },
		])(
			"passes the disabled state to the class function when the $scenario",
			async ({ rootDisabled, buttonDisabled }) => {
				const classNameSpy = vi.fn();
				const stepperProps = { disabled: buttonDisabled, class: classNameSpy };
				await setupStepper({
					defaultValue: undefined,
					disabled: rootDisabled,
					incrementProps: stepperProps,
					decrementProps: stepperProps,
				});

				expect(classNameSpy.mock.lastCall?.[0]).toHaveProperty("disabled", true);
			},
		);
	});
});
