// SliderStore on the fake platform: the values, changes and commits, the formatted values, the
// active thumb, the field's focus, touch and blur validation, the label claim and the reset.

import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { SliderStore } from "../../../src/components/slider/slider-store.svelte.js";
import type {
	SliderValue,
	SliderStoreDeps,
	SliderStoreProps,
} from "../../../src/components/slider/slider-types.js";
import {
	type FieldRootView,
	type FieldsetView,
	type LabelableView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import {
	createFakePlatform,
	fakeElement,
	focusApp,
	moveFocus,
	type FakeElement,
} from "../../kit/kit-fake-platform.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";
import { moveInput } from "../../kit/kit-move.js";

const event = { type: "event" } as never;

type Props = SliderStoreProps<PlatformTypes>;
type MutableProps = { -readonly [K in keyof Props]: Props[K] } & {
	value: SliderValue | undefined;
};

interface SetupOptions {
	field?: FieldRootView<PlatformTypes>;
	fieldset?: FieldsetView;
	labelable?: LabelableView;
	/** Runs `connect()`, as Slider.Root does. */
	connect?: boolean;
}

function setup(initial: Partial<MutableProps> = {}, options: SetupOptions = {}) {
	const formEvent = vi.fn((e: unknown) => e);
	const props = $state<MutableProps>({
		id: "slider",
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		onValueCommitted: undefined,
		disabled: undefined,
		min: undefined,
		max: undefined,
		step: undefined,
		largeStep: undefined,
		minStepsBetweenValues: undefined,
		orientation: undefined,
		thumbCollisionBehavior: undefined,
		thumbAlignment: undefined,
		name: undefined,
		form: undefined,
		format: undefined,
		locale: "en-US",
		ariaLabelledBy: undefined,
		rtl: false,
		...initial,
	});
	const platform = createFakePlatform({
		locale: intlLocale,
		// The thumbs a test registers are named in document order.
		order: { compare: (a, b) => (a as FakeElement).name.localeCompare((b as FakeElement).name) },
	});
	let store!: SliderStore;
	const destroy = root(() => {
		store = new SliderStore(() => props, {
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			field: options.field ?? NULL_FIELD,
			fieldset: options.fieldset ?? NULL_FIELDSET,
			labelable: options.labelable ?? NULL_LABELABLE,
			platform,
			formEvent: formEvent as SliderStoreDeps<PlatformTypes>["formEvent"],
		});
		if (options.connect) {
			store.connect();
		}
	});
	flushSync();
	/** Registers a thumb element for each value, in order. */
	const thumbs = () =>
		store.values.map((_, index) => {
			const thumb = fakeElement(`thumb ${index}`);
			store.thumbs.register(
				thumb,
				{ metadata: null, facts: () => ({}) as never },
				store.thumbs.createOwner(),
			);
			return thumb;
		});
	/** Focus moves to `element`, the platform has reported it, and a task has passed. */
	const focusOn = (element: object) => {
		moveFocus(platform, element);
		platform.scheduler.runMicrotasks();
		platform.scheduler.advance(0);
		flushSync();
	};
	return { props, store, destroy, formEvent, thumbs, focusOn, platform };
}

describe("SliderStore", () => {
	it("keeps the values clamped and sorted, and writes the default to an unset binding", () => {
		const { props, store } = setup({ defaultValue: [80, 120, -5] });
		expect(store.values).toEqual([0, 80, 100]);
		expect(props.value).toEqual([80, 120, -5]);
		expect(store.fieldValue).toEqual([0, 80, 100]);
	});

	it("puts the value and name on the change's event, and skips unchanged values", () => {
		const onValueChange = vi.fn();
		const { store, formEvent } = setup({
			defaultValue: 10,
			name: "volume",
			onValueChange,
		});
		const details = () => ({ reason: "none", event, cancel() {}, isCanceled: false }) as never;
		expect(store.setValue(10, details())).toBe(false);
		expect(store.setValue(Number.NaN, details())).toBe(false);
		expect(store.setValue(20, details())).toBe(true);
		expect(formEvent).toHaveBeenCalledWith(event, 20, "volume");
		expect(onValueChange).toHaveBeenCalledTimes(1);
	});

	it("applies a key or input change within the neighbours and commits it", () => {
		const onValueCommitted = vi.fn();
		const { store } = setup({ defaultValue: [20, 40], onValueCommitted });
		store.inputChange(60, 0, "keyboard", event);
		flushSync();
		expect(store.values).toEqual([40, 40]);
		expect(onValueCommitted).toHaveBeenCalledWith([40, 40], {
			reason: "keyboard",
			event,
		});
	});

	it("counts each accepted user change and the thumbs it moved, but no change on the input", () => {
		const onValueChange = vi.fn();
		const { props, store } = setup({ defaultValue: [20, 40], onValueChange });
		store.inputChange(30, 0, "keyboard", event);
		expect(store.userChanges.count).toBe(1);
		expect([0, 1].map((index) => store.userChanges.isMoved(index))).toEqual([true, false]);

		const drag = { reason: "drag", event, cancel() {}, isCanceled: false } as never;
		store.setValue([50, 50], drag);
		expect(store.userChanges.count).toBe(2);
		expect([0, 1].map((index) => store.userChanges.isMoved(index))).toEqual([true, true]);

		// The input announced its own change; a value the app sets and a canceled change count none.
		store.inputChange(45, 0, "input-change", event);
		props.value = [10, 90];
		onValueChange.mockImplementation((_value, details) => details.cancel());
		store.inputChange(20, 0, "keyboard", event);
		expect(store.userChanges.count).toBe(2);
	});

	it("counts a commit of the user's changes, with the thumbs they moved since the last one", () => {
		const { store } = setup({ defaultValue: [20, 40] });
		const drag = { reason: "drag", event, cancel() {}, isCanceled: false } as never;
		store.setValue([30, 40], drag);
		store.setValue([50, 50], drag);
		expect(store.userChanges.commits).toBe(0);

		store.commitValue([50, 50], "drag", event);
		expect(store.userChanges.commits).toBe(1);
		expect([0, 1].map((index) => store.userChanges.isCommitted(index))).toEqual([true, true]);

		// A commit with no accepted user change since the last one counts nothing.
		store.commitValue([50, 50], "drag", event);
		store.inputChange(45, 0, "input-change", event);
		expect(store.userChanges.commits).toBe(1);

		store.inputChange(40, 0, "keyboard", event);
		expect(store.userChanges.commits).toBe(2);
		expect([0, 1].map((index) => store.userChanges.isCommitted(index))).toEqual([true, false]);
	});

	it("ignores a change that breaks the minimum distance", () => {
		const onValueChange = vi.fn();
		const { store } = setup({
			defaultValue: [20, 40],
			minStepsBetweenValues: 10,
			onValueChange,
		});
		store.inputChange(35, 0, "input-change", event);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("formats the values and names the range's thumbs", () => {
		// `Intl.NumberFormatOptions`, which the platform's formatter takes whole.
		const format = { style: "currency", currency: "USD" };
		const { store } = setup({ defaultValue: [1000, 2000], max: 5000, format });
		expect(store.formattedValues).toEqual(["$1,000.00", "$2,000.00"]);
		expect(store.defaultAriaValueText(1)).toBe("$2,000.00 end range");
	});

	it("gives a single unformatted thumb, or none, no default value text", () => {
		const { store } = setup({ defaultValue: 30 });
		expect(store.defaultAriaValueText(0)).toBeUndefined();
		expect(store.defaultAriaValueText(-1)).toBeUndefined();
	});

	it("starts at min with the default range, step and axis", () => {
		const { store } = setup({ min: 10 });
		expect(store.values).toEqual([10]);
		expect(store.fieldValue).toBe(10);
		expect(store.state).toMatchObject({
			activeThumbIndex: -1,
			disabled: false,
			dragging: false,
			orientation: "horizontal",
			min: 10,
			max: 100,
			step: 1,
			minStepsBetweenValues: 0,
		});
		expect(store.largeStep).toBe(10);
		expect(store.thumbCollisionBehavior).toBe("push");
		expect(store.inset).toBe(false);
	});

	it("insets the thumbs for both edge alignments and scripts them only for edge", () => {
		const { props, store } = setup({ thumbAlignment: "edge" });
		expect(store.inset).toBe(true);
		expect(store.renderBeforeHydration).toBe(true);
		props.thumbAlignment = "edge-client-only";
		expect(store.inset).toBe(true);
		expect(store.renderBeforeHydration).toBe(false);
	});

	it("reverses the horizontal moves in rtl and steps by largeStep with Shift", () => {
		const { props, store } = setup({ defaultValue: 50, rtl: true });
		expect(store.moveValue(0, moveInput("right"))).toBe(49);
		expect(store.moveValue(0, moveInput("left", { shiftKey: true }))).toBe(60);
		props.rtl = false;
		expect(store.moveValue(0, moveInput("right"))).toBe(51);
	});

	it("names the root's label after its id", () => {
		const { store } = setup({ id: "volume" });
		expect(store.rootLabelId).toBe("volume-label");
	});

	describe("the active thumb", () => {
		it("remembers the last used thumb after the active one lets go", () => {
			const { store } = setup({ defaultValue: [20, 40] });
			store.setActive(1);
			expect(store.active).toBe(1);
			store.setActive(-1);
			expect(store.active).toBe(-1);
			expect(store.lastUsedThumbIndex).toBe(1);
		});

		it("forgets a last used thumb the values no longer have", () => {
			const { props, store } = setup({ defaultValue: [20, 40] });
			store.setActive(1);
			props.value = [20];
			expect(store.lastUsedThumbIndex).toBe(-1);
		});

		it("has no active thumb once disabled", () => {
			const { props, store } = setup({ defaultValue: 30 }, { connect: true });
			store.setActive(0);
			props.disabled = true;
			flushSync();
			expect(store.active).toBe(-1);
			expect(store.state.disabled).toBe(true);
		});
	});

	describe("in a Field", () => {
		it("takes the Field's name and disabled state", () => {
			const { field, state } = fieldStandIn({ name: "field-name" });
			const { store } = setup({ name: "own" }, { field });
			expect(store.name).toBe("field-name");
			state.disabled = true;
			expect(store.disabled).toBe(true);
		});

		it("is disabled by a disabled fieldset outside a Field", () => {
			expect(setup({}, { fieldset: { isNull: false, disabled: true } }).store.disabled).toBe(true);
			expect(setup({}, { fieldset: { isNull: false, disabled: false } }).store.disabled).toBe(
				false,
			);
		});

		it("touches the field on a key or input change", () => {
			const { field } = fieldStandIn();
			const { store } = setup({ defaultValue: 30 }, { field });
			store.inputChange(31, 0, "keyboard", event);
			expect(field.setTouched).toHaveBeenCalledWith(true);
		});

		it("lets a focused thumb hold the field's focus while enabled", () => {
			const { field } = fieldStandIn();
			const { store } = setup({ defaultValue: [20, 40] }, { field });
			const owner = { disabled: false };
			store.thumbFocused(1, owner);
			expect(store.active).toBe(1);
			store.thumbFocused(0, { disabled: true });
			expect(field.focus).toHaveBeenCalledExactlyOnceWith(owner);
			store.link.releaseFocus(owner);
			expect(field.blur).toHaveBeenCalledWith(owner);
		});

		it("changes nothing more when focus moves to another of its thumbs", () => {
			const { field } = fieldStandIn();
			const { store, thumbs, focusOn } = setup({ defaultValue: [20, 40] }, { field });
			const [first, second] = thumbs();
			focusOn(first!);
			store.thumbFocused(0, {});
			store.thumbBlurred(0, {});
			expect(store.active).toBe(-1);
			focusOn(second!);
			expect(field.setTouched).not.toHaveBeenCalled();
			expect(field.blur).not.toHaveBeenCalled();
		});

		it("touches and blurs the field when focus leaves, validating only in onBlur mode", () => {
			const onSubmit = fieldStandIn();
			const { store, focusOn } = setup({ defaultValue: [20, 40] }, { field: onSubmit.field });
			const owner = {};
			store.thumbBlurred(1, owner);
			focusOn(fakeElement("outside"));
			expect(onSubmit.field.setTouched).toHaveBeenCalledWith(true);
			expect(onSubmit.field.blur).toHaveBeenCalledWith(owner);
			expect(onSubmit.field.commit).not.toHaveBeenCalled();

			const onBlur = fieldStandIn({ validationMode: "onBlur" });
			const second = setup({ defaultValue: [20, 40] }, { field: onBlur.field });
			second.store.thumbBlurred(1, owner);
			second.focusOn(fakeElement("outside"));
			expect(onBlur.field.commit).toHaveBeenCalledWith([20, 40]);
		});

		it("touches the field when the window loses focus, though the thumb keeps the page's", () => {
			const { field } = fieldStandIn({ validationMode: "onBlur" });
			const { store, thumbs, focusOn, platform } = setup({ defaultValue: 20 }, { field });
			const [thumb] = thumbs();
			focusOn(thumb!);
			store.thumbFocused(0, {});
			store.thumbBlurred(0, {});
			focusApp(platform, false);
			focusOn(thumb!);
			expect(field.setTouched).toHaveBeenCalledWith(true);
			expect(field.commit).toHaveBeenCalledWith(20);
		});
	});

	describe("labels", () => {
		it("links Slider.Label's id once claimed, below the root's own aria-labelledby", () => {
			const { props, store } = setup();
			expect(store.ariaLabelledBy).toBeUndefined();
			const release = store.labelClaim.claim({}, "slider-label");
			expect(store.ariaLabelledBy).toBe("slider-label");
			props.ariaLabelledBy = "own-label";
			expect(store.ariaLabelledBy).toBe("own-label");
			props.ariaLabelledBy = undefined;
			release();
			expect(store.ariaLabelledBy).toBeUndefined();
		});

		it("claims the label for the labelable it is in too", () => {
			const releaseLabelable = vi.fn();
			const labelable = {
				...NULL_LABELABLE,
				labelClaim: { claim: vi.fn(() => releaseLabelable) },
			};
			const { store } = setup({}, { labelable });
			const token = {};
			const release = store.labelClaim.claim(token, "slider-label");
			expect(labelable.labelClaim.claim).toHaveBeenCalledWith(token, "slider-label");
			release();
			expect(releaseLabelable).toHaveBeenCalledOnce();
		});
	});

	describe("layout", () => {
		it("places the indicator from the first and the last inset thumb", () => {
			const { store } = setup({ defaultValue: [20, 50, 80] });
			store.setThumbPosition(0, 10);
			store.setThumbPosition(1, 50);
			store.setThumbPosition(2, 90);
			expect(store.indicatorPosition).toEqual([10, 90]);
		});

		it("keeps the control's element until the element attached last lets go", () => {
			const { store } = setup();
			const first = { name: "first" } as never;
			const second = { name: "second" } as never;
			const releaseFirst = store.setControlElement(first);
			store.setControlElement(second);
			releaseFirst();
			expect(store.controlElement).toBe(second);
		});
	});

	it("resets to defaultValue without calling onValueChange", () => {
		const onValueChange = vi.fn();
		const { props, store } = setup({ defaultValue: 30, onValueChange });
		props.value = 70;
		expect(store.reset()).toBe(true);
		expect(store.values).toEqual([30]);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("warns while max isn't above min", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		onTestFinished(() => warn.mockRestore());
		setup({ min: 50, max: 50 }, { connect: true });
		expect(warn).toHaveBeenCalledWith(expect.stringContaining("`max` must be greater than `min`"));
	});
});
