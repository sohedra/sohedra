// NumberField's steppers under the pointer, each the same way: a press steps once and syncs typed
// text first, a held press repeats (fake time: the hold's delays are behaviour, and under fake time
// the DOM is read with plain `expect` after the kit's `settle()`), touch and pen presses, and the
// presses a disabled or read-only field refuses.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

const START_AUTO_CHANGE_DELAY = 400;
const CHANGE_VALUE_TICK_DELAY = 60;

interface StepperCase {
	name: string;
	increment: boolean;
	label: string;
	/** Displayed values after 1, 2, 4 and 5 steps from `defaultValue={0}`. */
	steps: { 1: string; 2: string; 4: string; 5: string };
	/** Displayed value after one step from the typed text `100`. */
	fromDirty100: string;
	/** Values after one and two steps from `1.23456`. */
	fromFractional: [number, number];
	/** Root props one step short of the bound the stepper moves toward, and that bound. */
	boundary: { props: Record<string, unknown>; value: number };
	/** `onValueChange` values when the typed text `100` is synced and stepped, every change canceled. */
	canceledDirtyStepValues: number[];
	/** Value after one step from the typed text `7` with `step={2}` and `snapOnStep`. */
	snappedDirtyStep: number;
}

const cases: StepperCase[] = [
	{
		name: "NumberField.Increment",
		increment: true,
		label: "Increase",
		steps: { 1: "1", 2: "2", 4: "4", 5: "5" },
		fromDirty100: "101",
		fromFractional: [2.23456, 3.23456],
		boundary: { props: { defaultValue: 9, max: 10 }, value: 10 },
		canceledDirtyStepValues: [100, 100, 1],
		snappedDirtyStep: 8,
	},
	{
		name: "NumberField.Decrement",
		increment: false,
		label: "Decrease",
		steps: { 1: "-1", 2: "-2", 4: "-4", 5: "-5" },
		fromDirty100: "99",
		fromFractional: [0.23456, -0.76544],
		boundary: { props: { defaultValue: -9, min: -10 }, value: -10 },
		canceledDirtyStepValues: [100, 100, -1],
		snappedDirtyStep: 6,
	},
];

/** A finger's tap as a page sees it, dispatched: no real input presses with a touch pointer. */
function tap(button: Locator, clickFirst: boolean) {
	dispatch(button, "pointerdown", { pointerType: "touch" });
	if (clickFirst) {
		dispatch(button, "click", { detail: 1 });
		dispatch(button, "touchend");
	} else {
		dispatch(button, "touchend");
		dispatch(button, "click", { detail: 1 });
	}
}

describe.each(cases)(
	"$name",
	({
		increment,
		label,
		steps,
		fromDirty100,
		fromFractional,
		boundary,
		canceledDirtyStepValues,
		snappedDirtyStep,
	}) => {
		/** The demo with only this stepper, starting at 0. */
		async function setup(props: Record<string, unknown> = {}) {
			const screen = await render(NumberFieldDemo, {
				defaultValue: 0,
				withIncrement: increment,
				withDecrement: !increment,
				...props,
			});
			return {
				screen,
				input: screen.getByRole("textbox"),
				button: screen.getByRole("button", { name: label }),
			};
		}

		/** A screen reader's activation of the button: a click with no pointer press before it. */
		function activate(button: Locator) {
			(button.element() as HTMLElement).click();
		}

		describe("press", () => {
			it("seeds an empty field with 0", async () => {
				const { input, button } = await setup({ defaultValue: undefined });
				await userEvent.click(button);
				await expect.element(input).toHaveValue("0");
			});

			it("steps once from defaultValue=0", async () => {
				const { input, button } = await setup();
				await userEvent.click(button);
				await expect.element(input).toHaveValue(steps[1]);
			});

			it("seeds an empty range below zero with its value nearest 0", async () => {
				const { input, button } = await setup({ defaultValue: undefined, min: -10, max: -5 });
				await userEvent.click(button);
				// The first step on an empty field seeds the in-range value nearest 0 (the max here),
				// whatever the direction.
				await expect.element(input).toHaveValue("-5");
			});

			it("seeds an empty field in range without snapping it in the step's direction", async () => {
				const { input, button } = await setup({
					defaultValue: undefined,
					min: -10,
					max: -5,
					step: 2,
					snapOnStep: true,
				});
				await userEvent.click(button);
				// The seed isn't a step from a previous value, so it isn't snapped in a direction
				// (which would land on -6 or -4 clamped to -5).
				await expect.element(input).toHaveValue("-5");
			});

			it("calls onValueChange once per step", async () => {
				const handleValueChange = vi.fn();
				const { button } = await setup({
					defaultValue: undefined,
					onValueChange: handleValueChange,
				});

				await userEvent.click(button);
				expect(handleValueChange.mock.calls.length).toBe(1);

				await userEvent.click(button);
				expect(handleValueChange.mock.calls.length).toBe(2);
			});

			it("steps from a value set from outside", async () => {
				const { screen, input, button } = await setup({
					defaultValue: undefined,
					value: null,
					external: 1.23456,
				});

				await userEvent.click(screen.getByRole("button", { name: "external" }));
				await expect.element(input).toHaveValue((1.23456).toLocaleString());

				await userEvent.click(button);
				await expect.element(input).toHaveValue(fromFractional[0].toLocaleString());
			});

			it("steps an uncontrolled defaultValue from the number, not from its rounded text", async () => {
				const onValueChange = vi.fn();
				const { input, button } = await setup({ defaultValue: 1.23456, onValueChange });

				await expect.element(input).toHaveValue((1.23456).toLocaleString());

				await userEvent.click(button);

				expect(onValueChange.mock.calls.map((call) => call[0])).toEqual([fromFractional[0]]);
				await expect.element(input).toHaveValue(fromFractional[0].toLocaleString());
			});

			it("steps from the number after a blur formats the typed precision", async () => {
				const onValueChange = vi.fn();
				const { input, button } = await setup({ defaultValue: undefined, onValueChange });

				await userEvent.click(input);
				await userEvent.keyboard("1.23456");
				await tabAway();

				await expect.element(input).toHaveValue((1.23456).toLocaleString());

				await userEvent.click(button);
				await expect.element(input).toHaveValue(fromFractional[0].toLocaleString());

				await userEvent.click(button);
				expect(onValueChange.mock.lastCall?.[0]).toBe(fromFractional[1]);
				await expect.element(input).toHaveValue(fromFractional[1].toLocaleString());
			});

			it("commits no stale value when a step after an outside change is canceled", async () => {
				const onValueCommitted = vi.fn();
				let cancelNextChange = false;
				const { screen, button } = await setup({
					defaultValue: undefined,
					value: 0,
					external: 10,
					onValueChange: (_value: number | null, details: { cancel(): void }) => {
						if (cancelNextChange) {
							details.cancel();
						}
					},
					onValueCommitted,
				});

				// Activations without a pointer press: a press's release commits the current value
				// whatever its step did, which the case isn't about. A committed step first.
				activate(button);
				expect(onValueCommitted.mock.calls.length).toBe(1);
				expect(onValueCommitted.mock.lastCall?.[0]).toBe(Number(steps[1]));

				// The controlled value changes to 10 from outside.
				await userEvent.click(screen.getByRole("button", { name: "external" }));

				// Canceling the next step must not commit the earlier value.
				cancelNextChange = true;
				activate(button);

				expect(onValueCommitted.mock.calls.length).toBe(1);
			});
		});

		describe("with typed text not yet blurred", () => {
			it("steps from the text on an activation without a pointer press", async () => {
				const { input, button } = await setup();

				await userEvent.fill(input, "100");
				activate(button);

				await expect.element(input).toHaveValue(fromDirty100);
			});

			it("steps from the text on a pointer press", async () => {
				const { input, button } = await setup();

				await userEvent.fill(input, "100");
				await userEvent.click(button);

				await expect.element(input).toHaveValue(fromDirty100);
			});

			it("ignores a press of another pointer button", async () => {
				const onValueChange = vi.fn();
				// Controlled and pinned to 0, so the typed text stays out of step with the stored value
				// and any sync of it by the press would be reported.
				const { input, button } = await setup({ defaultValue: undefined, value: 0, onValueChange });

				await userEvent.fill(input, "100");
				onValueChange.mockClear();

				// A middle press, dispatched: the kit's pointer presses the main button only.
				dispatch(button, "pointerdown", { button: 1 });

				// A middle or right press must not even sync the text, let alone start a hold.
				expect(onValueChange).not.toHaveBeenCalled();
				await expect.element(input).toHaveValue("100");
			});

			it("neither steps from the text nor commits when its sync is canceled", async () => {
				const onValueChange = vi.fn((_value, details) => details.cancel());
				const onValueCommitted = vi.fn();
				const { input, button } = await setup({ onValueChange, onValueCommitted });

				await userEvent.fill(input, "100");
				// A keyboard or assistive technology activation reaches `onclick` without a
				// `pointerdown`.
				activate(button);

				// Both the sync and the step after it were refused: the step still runs (from the
				// stored 0, not the typed 100), the text stays, and nothing is committed.
				expect(onValueChange.mock.calls.map((call) => call[0])).toEqual(canceledDirtyStepValues);
				await expect.element(input).toHaveValue("100");
				expect(onValueCommitted).not.toHaveBeenCalled();
			});

			it("reports no snapped value between the typed text and the step", async () => {
				const onValueChange = vi.fn();
				const { input, button } = await setup({ step: 2, snapOnStep: true, onValueChange });

				await userEvent.fill(input, "7");
				onValueChange.mockClear();
				await userEvent.click(button);

				// Typing already reported 7, so the press reports only the step. Snapping the typed
				// "7" in the step's direction first would report another value (6).
				expect(onValueChange.mock.calls.map((call) => call[0])).toEqual([snappedDirtyStep]);
				await expect.element(input).toHaveValue(String(snappedDirtyStep));
			});
		});

		// Touch and pen presses are dispatched: no browser here emulates either pointer type.
		describe("touch", () => {
			it("treats a pen like a finger", async () => {
				const { button } = await setup();

				dispatch(button, "pointerdown", { pointerType: "pen", button: 0 });

				// A mouse press focuses the input; touch-like presses leave focus alone.
				expect(document.activeElement).toBe(document.body);
			});

			it.each([
				{ order: "click before touchend", clickFirst: true },
				{ order: "touchend before click", clickFirst: false },
			])(
				"always steps on a quick tap ($order, before the touch settles)",
				async ({ clickFirst }) => {
					const { input, button } = await setup();

					dispatch(button, "touchstart");
					dispatch(button, "mouseenter");
					tap(button, clickFirst);

					await expect.element(input).toHaveValue(steps[1]);

					dispatch(button, "touchstart");
					// No mouseenter comes after the first focus
					tap(button, clickFirst);

					await expect.element(input).toHaveValue(steps[2]);
				},
			);

			it("commits once on the first soft tap", async () => {
				const onValueCommitted = vi.fn();
				const { button } = await setup({ onValueCommitted });

				// The usual sequence of a tap, with the compatibility mouse events and click.
				dispatch(button, "touchstart");
				dispatch(button, "pointerdown", { pointerType: "touch" });
				dispatch(button, "touchend");
				dispatch(button, "mouseenter");
				dispatch(button, "click", { detail: 1 });

				expect(onValueCommitted.mock.calls.length).toBe(1);
				expect(onValueCommitted.mock.calls[0][0]).toBe(Number(steps[1]));
			});
		});

		describe("press and hold", () => {
			useFakeTime();

			async function holdForThreeTicks() {
				await rest(START_AUTO_CHANGE_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);
			}

			/** Presses the button with the real mouse and holds it. */
			async function press(button: Locator) {
				await userEvent.hover(button);
				const held = await holdPointer();
				await settle();
				return held;
			}

			it("steps on while the press is held", async () => {
				const { input, button } = await setup();

				const held = await press(button);
				expect(input.element()).toHaveValue(steps[1]);

				await holdForThreeTicks();
				expect(input.element()).toHaveValue(steps[4]);

				await held.release();
				await rest(CHANGE_VALUE_TICK_DELAY);

				expect(input.element()).toHaveValue(steps[4]);
			});

			it("doesn't step twice for the press and its click", async () => {
				const { input, button } = await setup();

				await userEvent.click(button);
				await settle();

				expect(input.element()).toHaveValue(steps[1]);
			});

			it("stops calling onValueChange once the bound is reached", async () => {
				const handleValueChange = vi.fn();
				const { input, button } = await setup({
					...boundary.props,
					onValueChange: handleValueChange,
				});

				const held = await press(button);

				expect(input.element()).toHaveValue(String(boundary.value));
				expect(handleValueChange.mock.calls.length).toBe(1);

				await rest(START_AUTO_CHANGE_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);

				expect(input.element()).toHaveValue(String(boundary.value));
				expect(handleValueChange.mock.calls.length).toBe(1);

				await held.release();
			});

			it("commits on release after a hold reaches the bound", async () => {
				const onValueCommitted = vi.fn();
				const { input, button } = await setup({ ...boundary.props, onValueCommitted });

				const held = await press(button);
				await rest(START_AUTO_CHANGE_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);

				expect(input.element()).toHaveValue(String(boundary.value));
				expect(onValueCommitted).not.toHaveBeenCalled();

				await held.release();
				await settle();

				expect(onValueCommitted.mock.calls.length).toBe(1);
				expect(onValueCommitted.mock.lastCall?.[0]).toBe(boundary.value);
			});

			it("commits no stale value when the hold's first step after typed text is canceled", async () => {
				const onValueCommitted = vi.fn();
				let cancelNextChange = false;
				const { screen, input, button } = await setup({
					defaultValue: undefined,
					value: 0,
					external: 10,
					onValueChange: (_value: number | null, details: { cancel(): void }) => {
						if (cancelNextChange) {
							cancelNextChange = false;
							details.cancel();
						}
					},
					onValueCommitted,
				});

				await userEvent.click(button);
				expect(onValueCommitted.mock.lastCall?.[0]).toBe(Number(steps[1]));

				await userEvent.click(screen.getByRole("button", { name: "external" }));
				await settle();
				expect(input.element()).toHaveValue("10");

				await userEvent.fill(input, "-");
				await settle();
				expect(input.element()).toHaveValue("-");

				cancelNextChange = true;
				await userEvent.click(button);
				await settle();

				expect(onValueCommitted.mock.calls.length).toBe(2);
				expect(onValueCommitted.mock.lastCall?.[0]).toBe(10);
			});

			it("stops stepping once the pointer leaves", async () => {
				const { input, button } = await setup();

				await press(button);
				expect(input.element()).toHaveValue(steps[1]);

				await holdForThreeTicks();
				expect(input.element()).toHaveValue(steps[4]);

				await userEvent.hover(input);
				await rest(CHANGE_VALUE_TICK_DELAY);

				expect(input.element()).toHaveValue(steps[4]);
			});

			it("steps again once the held pointer leaves and comes back", async () => {
				const { input, button } = await setup();

				await press(button);
				expect(input.element()).toHaveValue(steps[1]);

				await holdForThreeTicks();
				expect(input.element()).toHaveValue(steps[4]);

				await userEvent.hover(input);
				await rest(CHANGE_VALUE_TICK_DELAY);
				expect(input.element()).toHaveValue(steps[4]);

				await userEvent.hover(button);
				await rest(CHANGE_VALUE_TICK_DELAY);

				expect(input.element()).toHaveValue(steps[5]);
			});

			it("doesn't step again when the pointer leaves and comes back after the release", async () => {
				const { input, button } = await setup();

				const held = await press(button);
				expect(input.element()).toHaveValue(steps[1]);

				await holdForThreeTicks();
				expect(input.element()).toHaveValue(steps[4]);

				await held.release();
				await rest(CHANGE_VALUE_TICK_DELAY);
				expect(input.element()).toHaveValue(steps[4]);

				await userEvent.hover(input);
				await rest(CHANGE_VALUE_TICK_DELAY);
				expect(input.element()).toHaveValue(steps[4]);

				await userEvent.hover(button);
				await rest(CHANGE_VALUE_TICK_DELAY);

				expect(input.element()).toHaveValue(steps[4]);
			});

			it("ends a held mouse press once the field is disabled", async () => {
				const { screen, input, button } = await setup({ disabled: false });

				await press(button);
				expect(input.element()).toHaveValue(steps[1]);

				await screen.rerender({ disabled: true });

				await rest(START_AUTO_CHANGE_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);
				await rest(CHANGE_VALUE_TICK_DELAY);

				expect(input.element()).toHaveValue(steps[1]);

				await screen.rerender({ disabled: false });
				await userEvent.hover(input);
				await userEvent.hover(button);
				await settle();

				expect(input.element()).toHaveValue(steps[1]);
			});

			it("drops the compatibility click of a touch press once the field is disabled", async () => {
				const { screen, input, button } = await setup({ disabled: false });

				// A touch press, dispatched: no browser here emulates a touch pointer.
				dispatch(button, "touchstart");
				dispatch(button, "pointerdown", { pointerType: "touch" });

				await screen.rerender({ disabled: true });
				await screen.rerender({ disabled: false });

				dispatch(button, "pointerup", { pointerType: "touch" });
				dispatch(button, "touchend");
				dispatch(button, "mouseenter");
				dispatch(button, "click", { detail: 1 });

				expect(input.element()).toHaveValue("0");
			});

			it("removes its release listener on the window when it unmounts during a hold", async () => {
				const addEventListener = vi.spyOn(window, "addEventListener");
				const removeEventListener = vi.spyOn(window, "removeEventListener");

				try {
					const { screen, button } = await setup({ mounted: true });
					await press(button);

					const pointerUpListener = addEventListener.mock.calls.find(
						([type]) => type === "pointerup",
					);
					expect(pointerUpListener).toBeDefined();

					await screen.rerender({ mounted: false });

					// The listener is removed without repeating `{ once: true }` (only `capture` matters
					// to `removeEventListener`), so the options aren't compared.
					expect(
						removeEventListener.mock.calls.some(
							([type, listener]) => type === "pointerup" && listener === pointerUpListener?.[1],
						),
					).toBe(true);
				} finally {
					addEventListener.mockRestore();
					removeEventListener.mockRestore();
				}
			});
		});

		// A disabled or read-only stepper is disabled, so its clicks skip the wait for it to be
		// enabled.
		describe("while disabled or read-only", () => {
			it("doesn't step while read-only", async () => {
				const { input, button } = await setup({ defaultValue: undefined, readOnly: true });

				await userEvent.click(button, { force: true });
				await expect.element(input).toHaveValue("");
			});

			it("doesn't step while the root is disabled", async () => {
				const handleValueChange = vi.fn();
				const { input, button } = await setup({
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
				const { input, button } = await setup({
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
					await setup({
						defaultValue: undefined,
						disabled: rootDisabled,
						incrementProps: stepperProps,
						decrementProps: stepperProps,
					});

					expect(classNameSpy.mock.lastCall?.[0]).toHaveProperty("disabled", true);
				},
			);
		});
	},
);
