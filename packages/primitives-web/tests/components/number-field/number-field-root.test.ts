// NumberField.Root's props as a user meets them: the value it shows, the changes and commits it
// reports, its states, the step sizes, the format and locale, and the keyboard it asks for.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import type {
	NumberFieldRootChangeEventDetails,
	NumberFieldRootCommitEventDetails,
} from "#lib/components/number-field/number-field-types.js";
import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { holdKey, tabAway } from "../../kit/kit-keyboard.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";
import NumberFieldInField from "./fixtures/number-field-in-field.svelte";

type ChangeCall = [number | null, NumberFieldRootChangeEventDetails];
type CommitCall = [number | null, NumberFieldRootCommitEventDetails];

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
	describe("prop: defaultValue", () => {
		it("shows a number value", async () => {
			const { input } = await setup({ defaultValue: 1 });
			await expect.element(input).toHaveValue("1");
		});

		it("shows nothing for an `undefined` value", async () => {
			const { input } = await setup();
			await expect.element(input).toHaveValue("");
		});
	});

	describe("prop: value", () => {
		it("shows a number value that changes over time", async () => {
			const { screen, input } = await setup({ value: 1 });
			await expect.element(input).toHaveValue("1");
			await screen.rerender({ value: 2 });
			await expect.element(input).toHaveValue("2");
		});

		it("shows nothing for an `undefined` value", async () => {
			const { input } = await setup({ value: undefined });
			await expect.element(input).toHaveValue("");
		});

		it("shows nothing for a `null` value", async () => {
			const { input } = await setup({ value: null });
			await expect.element(input).toHaveValue("");
		});

		it("reports `null` when the input holds only spaces", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: 1, onValueChange });
			await userEvent.fill(input, "  ");
			expect(onValueChange.mock.calls[0][0]).toBe(null);
		});
	});

	describe("prop: onValueChange", () => {
		it("is called when the value changes", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: 1, onValueChange });
			await userEvent.fill(input, "2");
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(2);
		});

		it("is called with a number when the value was `null`", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: null, onValueChange });
			await userEvent.fill(input, "5");
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(5);
		});

		it("is called with `null` when the input is emptied", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ value: 5, onValueChange });
			await userEvent.fill(input, "");
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0][0]).toBe(null);
		});

		it("gives the reason for typing that parses", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ onValueChange });

			await userEvent.fill(input, "12");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			const [, details] = onValueChange.mock.calls[0] as ChangeCall;
			expect(details.reason).toBe(REASONS.inputChange);
		});

		it("gives the reason for clearing the value", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 5, onValueChange });

			await userEvent.fill(input, "");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			const [, details] = onValueChange.mock.calls[0] as ChangeCall;
			expect(details.reason).toBe(REASONS.inputClear);
		});

		it("gives the reason for a keyboard step", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 1, onValueChange });

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowUp}");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			const [, details] = onValueChange.mock.calls[0] as ChangeCall;
			expect(details.reason).toBe("keyboard");
		});

		it("gives the reason for an increment press", async () => {
			const onValueChange = vi.fn();
			const { increase } = await setup({ defaultValue: 1, onValueChange });

			await userEvent.click(increase);

			expect(onValueChange.mock.calls.length).toBe(1);
			const [, details] = onValueChange.mock.calls[0] as ChangeCall;
			expect(details.reason).toBe("increment-press");
		});

		it("gives the reason for a decrement press", async () => {
			const onValueChange = vi.fn();
			const { decrease } = await setup({ defaultValue: 1, onValueChange });

			await userEvent.click(decrease);

			expect(onValueChange.mock.calls.length).toBe(1);
			const [, details] = onValueChange.mock.calls[0] as ChangeCall;
			expect(details.reason).toBe("decrement-press");
		});

		it("gives the reason for a wheel step", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ allowWheelScrub: true, defaultValue: 4, onValueChange });

			await userEvent.click(input);
			await userEvent.wheel(input, { delta: { y: -100 } });

			expect(onValueChange.mock.calls.length).toBe(1);
			const [, details] = onValueChange.mock.calls[0] as ChangeCall;
			expect(details.reason).toBe("wheel");
		});
	});

	describe("prop: onValueCommitted", () => {
		it("is called on blur with the number the text parses to", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({ onValueCommitted });

			await userEvent.fill(input, "123.");
			await tabAway();

			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(123);
		});

		it("is called with null on blur once the input is cleared", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({ defaultValue: 5, onValueCommitted });

			await userEvent.fill(input, "");
			await tabAway();

			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(null);
		});

		it("reports and shows the value clamped to max on blur, not the typed one", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({ max: 10, onValueCommitted });

			await userEvent.fill(input, "1000");
			await tabAway();

			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(10);
			await expect.element(input).toHaveValue("10");
		});

		it("reports and shows the value clamped to min on blur, not the typed one", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({ min: 0, onValueCommitted });

			await userEvent.fill(input, "-50");
			await tabAway();

			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.calls[0][0]).toBe(0);
			await expect.element(input).toHaveValue("0");
		});

		it("is called for each step of ArrowUp, ArrowDown, Home and End", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({ defaultValue: 0, min: -10, max: 10, onValueCommitted });

			await userEvent.click(input);

			await userEvent.keyboard("{ArrowUp}");
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(1);

			await userEvent.keyboard("{ArrowDown}");
			expect(onValueCommitted.mock.calls.length).toBe(2);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(0);

			await userEvent.keyboard("{Home}");
			expect(onValueCommitted.mock.calls.length).toBe(3);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(-10);

			await userEvent.keyboard("{End}");
			expect(onValueCommitted.mock.calls.length).toBe(4);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(10);
		});

		it("is called for each press of the steppers", async () => {
			const onValueCommitted = vi.fn();
			const { input, increase, decrease } = await setup({ defaultValue: 0, onValueCommitted });

			await userEvent.click(increase);
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(1);
			await expect.element(input).toHaveValue("1");

			await userEvent.click(decrease);
			expect(onValueCommitted.mock.calls.length).toBe(2);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(0);
			await expect.element(input).toHaveValue("0");
		});

		it("gives the reason of each stepper press", async () => {
			const onValueCommitted = vi.fn();
			const { increase, decrease } = await setup({ defaultValue: 0, onValueCommitted });

			await userEvent.click(increase);
			expect((onValueCommitted.mock.lastCall as CommitCall)[1].reason).toBe(REASONS.incrementPress);

			await userEvent.click(decrease);
			expect((onValueCommitted.mock.lastCall as CommitCall)[1].reason).toBe(REASONS.decrementPress);
		});

		it("is not called when an untouched empty field is blurred", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({ onValueCommitted });

			await userEvent.click(input);
			await tabAway();

			expect(onValueCommitted.mock.calls.length).toBe(0);
		});

		it("is not called for keyboard steps that leave the value as it was", async () => {
			const onValueCommitted = vi.fn();
			const { input } = await setup({ defaultValue: 5, min: 0, max: 5, onValueCommitted });
			await userEvent.click(input);

			await userEvent.keyboard("{ArrowUp}");
			await userEvent.keyboard("{End}");
			expect(onValueCommitted.mock.calls.length).toBe(0);

			await userEvent.keyboard("{ArrowDown}");
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(4);
		});

		it("is called once per press and release, even when the pointer leaves and returns", async () => {
			const onValueCommitted = vi.fn();
			const { input, increase } = await setup({ defaultValue: 0, onValueCommitted });

			await userEvent.hover(increase);
			const press = await holdPointer();
			await userEvent.hover(input);
			await userEvent.hover(increase);
			await press.release();

			expect(onValueCommitted.mock.calls.length).toBe(1);
		});

		it("is not called for a keyboard step whose change is canceled", async () => {
			const onValueChange = vi.fn((_value: number | null, details: { cancel(): void }) =>
				details.cancel(),
			);
			const onValueCommitted = vi.fn();
			const { input } = await setup({ defaultValue: 0, onValueChange, onValueCommitted });
			await userEvent.click(input);

			await userEvent.keyboard("{ArrowUp}");

			await expect.element(input).toHaveValue("0");
			expect(onValueCommitted.mock.calls.length).toBe(0);
		});

		it("is not called on blur for a clear whose change is canceled", async () => {
			const onValueChange = vi.fn((_value: number | null, details: { cancel(): void }) =>
				details.cancel(),
			);
			const onValueCommitted = vi.fn();
			const { input } = await setup({ defaultValue: 5, onValueChange, onValueCommitted });

			await userEvent.fill(input, "");
			await tabAway();

			expect(onValueCommitted.mock.calls.length).toBe(0);
		});
	});

	describe("prop: disabled", () => {
		it("disables the input", async () => {
			const { input } = await setup({ disabled: true });
			await expect.element(input).toHaveAttribute("disabled");
		});
	});

	describe("prop: readOnly", () => {
		it("makes the input read-only", async () => {
			const { input } = await setup({ readOnly: true });
			await expect.element(input).toHaveAttribute("readonly");
		});

		it("still shows data-focused while a read-only field is focused", async () => {
			const screen = await render(NumberFieldInField, { readOnly: true });
			const input = screen.getByRole("textbox");

			await userEvent.click(input);
			await expect.element(input).toHaveAttribute("data-focused", "");

			await tabAway();
			await expect.element(input).not.toHaveAttribute("data-focused");
		});

		it("puts no aria-readonly on the steppers, which are unavailable instead", async () => {
			const { input, increase, decrease } = await setup({ readOnly: true });

			// `aria-readonly` isn't valid on the `button` role; the readonly state lives on the input,
			// and the steppers are exposed as unavailable through disabled semantics instead.
			await expect.element(input).toHaveAttribute("readonly");
			await expect.element(increase).not.toHaveAttribute("aria-readonly");
			await expect.element(decrease).not.toHaveAttribute("aria-readonly");
			await expect.element(increase).toHaveAttribute("aria-disabled", "true");
			await expect.element(decrease).toHaveAttribute("aria-disabled", "true");
		});
	});

	describe("prop: required", () => {
		it("makes the input required", async () => {
			const { input } = await setup({ required: true });
			await expect.element(input).toHaveAttribute("required");
		});
	});

	describe("prop: name", () => {
		it("puts the name on the hidden input", async () => {
			const { screen } = await setup({ name: "test" });
			const hiddenInput = screen.container.querySelector("input[aria-hidden][type=number]");
			await expect.element(hiddenInput!).toHaveAttribute("name", "test");
		});

		it("makes the hidden input read-only when the field is", async () => {
			const { screen } = await setup({ name: "test", readOnly: true });
			const hiddenInput = screen.container.querySelector("input[aria-hidden][type=number]");
			await expect.element(hiddenInput!).toHaveAttribute("readonly");
		});
	});

	describe("prop: min", () => {
		it("keeps the reported value from going below `min`", async () => {
			const fn = vi.fn();
			const { input } = await setup({ value: 5, onValueChange: fn, min: 5 });

			await userEvent.fill(input, "4");

			await expect.element(input).toHaveValue("4");
			expect(fn.mock.calls[0][0]).toBe(5);
		});

		it("lets the value go above `min`", async () => {
			const fn = vi.fn();
			const { input } = await setup({ value: 5, onValueChange: fn, min: 5 });

			await userEvent.fill(input, "6");

			await expect.element(input).toHaveValue("6");
		});
	});

	describe("prop: max", () => {
		it("keeps the reported value from going above `max`", async () => {
			const fn = vi.fn();
			const { input } = await setup({ value: 5, onValueChange: fn, max: 5 });

			await userEvent.fill(input, "6");

			await expect.element(input).toHaveValue("6");
			expect(fn.mock.calls[0][0]).toBe(5);
		});

		it("lets the value go below `max`", async () => {
			const fn = vi.fn();
			const { input } = await setup({ value: 5, onValueChange: fn, max: 5 });

			await userEvent.fill(input, "4");

			await expect.element(input).toHaveValue("4");
			expect(fn.mock.calls[0][0]).toBe(4);
		});
	});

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

			expect(onValueChange.mock.lastCall?.[0]).toBe(100000000000000.1 + 0.1);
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

	describe("prop: format", () => {
		it("formats the text again when the format changes at the same value", async () => {
			const { screen, input } = await setup({ value: 1000 });
			await expect.element(input).toHaveValue(new Intl.NumberFormat().format(1000));

			await screen.rerender({ format: { style: "currency", currency: "USD" } });
			await expect
				.element(input)
				.toHaveValue(
					new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(1000),
				);
		});

		it("formats the value with the given options", async () => {
			const { input } = await setup({
				defaultValue: 1000,
				format: { style: "currency", currency: "USD" },
			});
			const expectedValue = new Intl.NumberFormat(undefined, {
				style: "currency",
				currency: "USD",
			}).format(1000);
			await expect.element(input).toHaveValue(expectedValue);
		});

		it("shows a controlled value set from outside", async () => {
			const { screen, input } = await setup({ value: 1, external: 1234, externalLabel: "set" });

			await expect.element(input).toHaveValue("1");

			await userEvent.click(screen.getByRole("button", { name: "set" }));
			await expect.element(input).toHaveValue((1234).toLocaleString());
		});
	});

	describe("prop: locale", () => {
		it("formats the value in the given locale", async () => {
			const { input } = await setup({ defaultValue: 1000.5, locale: "de-DE" });

			// In German locale, numbers use dot as thousands separator and comma as decimal separator
			const expectedValue = new Intl.NumberFormat("de-DE").format(1000.5);
			await expect.element(input).toHaveValue(expectedValue);
		});

		it("formats the value in the default locale without one", async () => {
			const { input } = await setup({ defaultValue: 1000.5 });
			const expectedValue = new Intl.NumberFormat().format(1000.5);
			await expect.element(input).toHaveValue(expectedValue);
		});

		it("steps a value in a locale that groups thousands with a space", async () => {
			const { input, increase } = await setup({ defaultValue: 12345.5, locale: "pl" });

			const expectedValue = new Intl.NumberFormat("pl").format(12345.5);
			await expect.element(input).toHaveValue(expectedValue);

			await userEvent.click(increase);

			const newExpectedValue = new Intl.NumberFormat("pl").format(12346.5);
			await expect.element(input).toHaveValue(newExpectedValue);
		});
	});

	describe("the keyboard it asks for", () => {
		it("asks for the numeric keyboard", async () => {
			const { input } = await setup();
			await expect.element(input).toHaveAttribute("inputmode", "numeric");
		});

		describe("on iOS", () => {
			// The iOS numeric software keyboard has no decimal key, and no minus key at all, so the
			// input mode is widened just enough to keep every valid character typeable.
			function onIos() {
				const ios = vi.spyOn(userAgent.os, "ios", "get").mockReturnValue(true);
				const apple = vi.spyOn(userAgent.os, "apple", "get").mockReturnValue(true);
				return () => {
					ios.mockRestore();
					apple.mockRestore();
				};
			}

			it("asks for the decimal keyboard when negative values are impossible", async () => {
				const restore = onIos();
				try {
					const { input } = await setup({ min: 0 });
					await expect.element(input).toHaveAttribute("inputmode", "decimal");
				} finally {
					restore();
				}
			});

			it("asks for the text keyboard when negative values are allowed", async () => {
				const restore = onIos();
				try {
					const { input } = await setup({ min: -5 });
					await expect.element(input).toHaveAttribute("inputmode", "text");
				} finally {
					restore();
				}
			});

			it("asks for the text keyboard when no minimum is set", async () => {
				const restore = onIos();
				try {
					const { input } = await setup();
					await expect.element(input).toHaveAttribute("inputmode", "text");
				} finally {
					restore();
				}
			});
		});
	});

	// A key whose default the field keeps: the case is the event's cancellation, which no real
	// key press reports, so the keys are dispatched.
	it("lets the minus key through when min is 0 and out-of-range values are allowed", async () => {
		const { input } = await setup({ min: 0, allowOutOfRange: true });
		(input.element() as HTMLElement).focus();

		// The minus key must not be blocked, so native underflow validation is reachable.
		expect(dispatch(input, "keydown", { key: "-" })).toBe(true);
	});
});
