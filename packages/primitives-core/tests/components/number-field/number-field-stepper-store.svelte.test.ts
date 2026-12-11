// NumberFieldStepperStore on the fake platform: when Increment and Decrement are disabled, what a
// click and a press step, the typed text a press applies first, and the hold's repeats and commit.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	NumberFieldStepperStore,
	NumberFieldStore,
	type NumberFieldStoreProps,
	type StepperPressFacts,
} from "../../../src/components/number-field/index.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

type MutableProps = { -readonly [K in keyof NumberFieldStoreProps<PlatformTypes>]?: unknown } & {
	value?: number | null | undefined;
};

const press: StepperPressFacts<PlatformTypes> = { event: { type: "pointerdown" }, modifiers: {} };
const mouse = { pointerType: "mouse", x: 0, y: 0 } as const;
const touch = { pointerType: "touch", x: 0, y: 0 } as const;

/** A number field and its two steppers, as NumberField.Root and its buttons build them. */
function setup(initial: MutableProps = {}, stepper: { disabled?: boolean } = {}) {
	const props = $state<MutableProps>({ locale: "en-US", ...initial });
	const own = $state(stepper);
	const platform = createFakePlatform({ locale: intlLocale });
	const releases: Array<(input: StepperPressFacts<PlatformTypes>) => void> = [];
	const listeners = {
		listenForRelease(release: (input: StepperPressFacts<PlatformTypes>) => void) {
			releases.push(release);
			return () => releases.splice(releases.indexOf(release), 1);
		},
		blockContextMenu: () => () => {},
	};
	let field!: NumberFieldStore;
	let increment!: NumberFieldStepperStore;
	let decrement!: NumberFieldStepperStore;
	root(() => {
		field = new NumberFieldStore(() => props as NumberFieldStoreProps<PlatformTypes>, {
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			field: NULL_FIELD,
			fieldset: NULL_FIELDSET,
			labelable: NULL_LABELABLE,
			defaultId: "input",
			platform,
		});
		increment = new NumberFieldStepperStore(() => ({ disabled: own.disabled }), {
			root: field,
			listeners,
			isIncrement: true,
			platform,
		});
		decrement = new NumberFieldStepperStore(() => ({ disabled: own.disabled }), {
			root: field,
			listeners,
			isIncrement: false,
			platform,
		});
	});
	flushSync();
	/** The press ends anywhere: the release listeners run once. */
	const release = () => releases.splice(0).forEach((listener) => listener(press));
	return { props, own, platform, field, increment, decrement, release };
}

describe("NumberFieldStepperStore", () => {
	describe("disabled", () => {
		it("disables Increment at max and Decrement at min, and neither in between", () => {
			const { props, increment, decrement } = setup({ value: 5, min: 0, max: 10 });
			expect(increment.disabled).toBe(false);
			expect(decrement.disabled).toBe(false);
			props.value = 10;
			flushSync();
			expect(increment.disabled).toBe(true);
			expect(decrement.disabled).toBe(false);
			props.value = 0;
			flushSync();
			expect(increment.disabled).toBe(false);
			expect(decrement.disabled).toBe(true);
		});

		it("is disabled by its own prop and by the field's, and stays enabled while empty", () => {
			const { props, own, increment } = setup({ value: null, max: 0 });
			expect(increment.disabled).toBe(false);
			own.disabled = true;
			flushSync();
			expect(increment.disabled).toBe(true);
			own.disabled = false;
			props.disabled = true;
			flushSync();
			expect(increment.disabled).toBe(true);
		});

		it("doesn't step on a read-only field, though its state isn't disabled", () => {
			const { props, increment } = setup({ value: 1, readOnly: true });
			expect(increment.disabled).toBe(false);
			expect(increment.interactive).toBe(false);
			increment.click(press, { defaultPrevented: false, detail: 0 });
			expect(props.value).toBe(1);
		});
	});

	describe("a click", () => {
		it("steps once and commits a keyboard or assistive click", () => {
			const onValueCommitted = vi.fn();
			const { props, increment, decrement } = setup({ value: 1, onValueCommitted });
			increment.click(press, { defaultPrevented: false, detail: 0 });
			expect(props.value).toBe(2);
			expect(onValueCommitted).toHaveBeenCalledWith(
				2,
				expect.objectContaining({ reason: "increment-press" }),
			);
			decrement.click(press, { defaultPrevented: false, detail: 0 });
			expect(props.value).toBe(1);
		});

		it("skips the click that follows a mouse press, which already stepped", () => {
			const { props, increment } = setup({ value: 1 });
			increment.click(press, { defaultPrevented: false, detail: 1 });
			expect(props.value).toBe(1);
		});
	});

	describe("a press", () => {
		it("applies the typed text, then steps from it", () => {
			const { props, field, increment } = setup({ value: 1 });
			field.holdText("7");
			increment.pointerDown(press, mouse, () => {});
			expect(props.value).toBe(8);
		});

		it("moves focus to the input for a mouse press, not for a touch", () => {
			const { increment, release } = setup({ value: 1 });
			const focusInput = vi.fn();
			increment.pointerDown(press, mouse, focusInput);
			release();
			expect(focusInput).toHaveBeenCalledTimes(1);
			increment.pointerDown(press, touch, focusInput);
			expect(focusInput).toHaveBeenCalledTimes(1);
		});

		it("repeats while held, after 400 ms every 60 ms, and commits once on release", () => {
			const onValueCommitted = vi.fn();
			const { props, platform, increment, release } = setup({ value: 0, onValueCommitted });
			increment.pointerDown(press, mouse, () => {});
			expect(props.value).toBe(1);
			platform.scheduler.advance(400);
			expect(props.value).toBe(1);
			platform.scheduler.advance(60);
			expect(props.value).toBe(2);
			platform.scheduler.advance(120);
			expect(props.value).toBe(4);
			expect(onValueCommitted).not.toHaveBeenCalled();
			release();
			platform.scheduler.advance(600);
			expect(props.value).toBe(4);
			expect(onValueCommitted).toHaveBeenCalledTimes(1);
			expect(onValueCommitted).toHaveBeenCalledWith(
				4,
				expect.objectContaining({ reason: "increment-press" }),
			);
		});

		it("refuses a press while not interactive", () => {
			const { props, increment } = setup({ value: 1, disabled: true });
			expect(increment.pointerDown(press, mouse, () => {})).toBe(false);
			expect(props.value).toBe(1);
		});
	});
});
