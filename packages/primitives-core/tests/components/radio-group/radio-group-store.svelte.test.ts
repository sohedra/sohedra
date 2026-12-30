// RadioGroupStore: its value and its change callback, clearing a bound value, a form reset, what
// its field and fieldset give it (disabled, name, its label), the form value, the select-on-focus
// flag, focus leaving the group, the input `inputRef` forwards, and its roving tab stop.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	RadioGroupStore,
	type RadioGroupStoreProps,
} from "../../../src/components/radio-group/index.js";
import {
	type FieldRootView,
	type FieldsetView,
	type LabelableView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import { bound } from "../../../src/foundation/kernel/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import {
	createFakePlatform,
	type FakeElement,
	fakeElement,
	type FakePlatform,
	type FakeTypes,
	moveFocus,
} from "../../kit/kit-fake-platform.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";
import { element } from "../../kit/kit-stand-ins.js";

/** RadioGroup's props as `$state`, the way the component exposes them, with the binding. */
type Props = RadioGroupStoreProps<FakeTypes, string> & { value: string | null | undefined };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

const DEFAULTS: MutableProps = {
	value: undefined,
	defaultValue: undefined,
	onValueChange: undefined,
	disabled: undefined,
	readOnly: undefined,
	required: undefined,
	name: undefined,
	form: undefined,
	rtl: false,
};

/** The store as RadioGroup builds it, connected, in `field` and `fieldset` when given. */
function setup(
	initial: Partial<MutableProps> = {},
	field: FieldRootView = NULL_FIELD,
	fieldset: FieldsetView = NULL_FIELDSET,
	labelable: LabelableView = NULL_LABELABLE,
	/** The platform the group reads itself that focus left it on, if it does. */
	leaves: FakePlatform | null = null,
) {
	const props = $state<MutableProps>({ ...DEFAULTS, ...initial });
	const platform = createFakePlatform({ order: { compare: () => 0 } });
	let store!: RadioGroupStore<FakeTypes, string>;
	root(() => {
		store = new RadioGroupStore(() => props, {
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			field,
			fieldset,
			labelable,
			order: platform.order,
			leave: leaves ? { focus: leaves.focus.record, scheduler: leaves.scheduler } : undefined,
		});
		store.connect();
	});
	flushSync();
	return { props, store };
}

describe("RadioGroupStore", () => {
	describe("in a field or fieldset", () => {
		it("is disabled by its Fieldset, and not by an enabled one or none", () => {
			expect(setup({}, NULL_FIELD, { isNull: false, disabled: true }).store.disabled).toBe(true);
			expect(setup({}, NULL_FIELD, { isNull: false, disabled: false }).store.disabled).toBe(false);
			expect(setup().store.disabled).toBe(false);
		});

		it("takes disabled and name from its field over its own", () => {
			const { store } = setup({ name: "own" }, { ...NULL_FIELD, disabled: true, name: "field" });
			expect(store.disabled).toBe(true);
			expect(store.name).toBe("field");
			expect(store.state.disabled).toBe(true);
			expect(store.field.name).toBe("field");
		});

		it("is named by its field's label, else its fieldset's legend", () => {
			const fieldset = { ...NULL_FIELDSET, isNull: false, legendId: "legend" } as FieldsetView;
			expect(setup({}, NULL_FIELD, fieldset).store.labelledBy).toBe("legend");
			const labelable = { ...NULL_LABELABLE, labelId: "label" } as LabelableView;
			const { store } = setup({}, NULL_FIELD, fieldset, labelable);
			expect(store.labelledBy).toBe("label");
			expect(store.labelable).toBe(labelable);
		});
	});

	it("puts its read-only and required states in its state", () => {
		const { store } = setup({ readOnly: true, required: true, form: "other" });
		expect(store.state.readOnly).toBe(true);
		expect(store.state.required).toBe(true);
		expect(store.form).toBe("other");
	});

	it("starts from defaultValue, and calls onValueChange before committing unless it cancels", () => {
		const onValueChange = vi.fn();
		const { props, store } = setup({ defaultValue: "a", onValueChange });
		expect(store.checkedValue).toBe("a");

		expect(store.setValue("b", details())).toBe(true);
		expect(onValueChange).toHaveBeenCalledWith("b", expect.anything());
		expect(props.value).toBe("b");

		onValueChange.mockImplementation((_value: string, d: { cancel(): void }) => d.cancel());
		expect(store.setValue("c", details())).toBe(false);
		expect(store.checkedValue).toBe("b");
	});

	it("clears the selection when a value the parent gave becomes undefined", () => {
		const { props, store } = setup({ value: "a" });
		props.value = undefined;
		expect(store.checkedValue).toBe(null);
	});

	it("keeps its own selection when an unbound value it wrote is dropped", () => {
		const { props, store } = setup();
		store.setValue("a", details());
		props.value = undefined;
		expect(store.checkedValue).toBe("a");
	});

	it("resets to defaultValue without calling onValueChange, and resets its field link", () => {
		const onValueChange = vi.fn();
		const { field } = fieldStandIn();
		const { store } = setup({ defaultValue: "a", onValueChange }, field);
		store.setValue("b", details());
		onValueChange.mockClear();

		expect(store.reset()).toBe(true);

		expect(store.checkedValue).toBe("a");
		expect(store.defaultValue).toBe("a");
		expect(onValueChange).not.toHaveBeenCalled();
		expect(field.reset).toHaveBeenCalledExactlyOnceWith("a");
	});

	describe("as its field's control", () => {
		it("submits the value only while its radio's input would be submitted", () => {
			let submitted = new Set<string>();
			const field = { ...NULL_FIELD, submittedInputValues: () => submitted } as FieldRootView;
			const { store } = setup({ defaultValue: "a" }, field);
			expect(store.formValue()).toBe(null);
			submitted = new Set(["a"]);
			expect(store.formValue()).toBe("a");
			expect(store.link.getFormValue?.()).toBe("a");
		});

		it("is filled while a radio is checked, compares values by identity, and is focused through its field", () => {
			const control = element("radio");
			const { store } = setup({}, { ...NULL_FIELD, inputControl: () => control } as FieldRootView);
			expect(store.link.filled).toBe(false);
			expect(store.link.value).toBe(null);
			store.setValue("a", details());
			expect(store.link.filled).toBe(true);
			expect(store.link.sameValue?.("a", "a")).toBe(true);
			expect(store.link.sameValue?.("a", "b")).toBe(false);
			expect(store.link.element).toBe(control);
		});
	});

	it("selects on focus after an arrow key, until a radio did or focus left", () => {
		const setTouched = vi.fn();
		const field = { ...NULL_FIELD, setTouched } as FieldRootView;
		const { store } = setup({}, field);
		store.arrowKeyDown();
		expect(store.selectOnFocus).toBe(true);
		store.selectedOnFocus();
		expect(store.selectOnFocus).toBe(false);

		store.arrowKeyDown();
		store.focusLeft();
		expect(store.selectOnFocus).toBe(false);
		expect(setTouched).toHaveBeenCalledWith(true);
	});

	it("releases the focused radio's field focus when focus leaves the group", () => {
		const { store } = setup();
		const release = vi.fn();
		store.radioFocused(release);
		store.focusLeft();
		expect(release).toHaveBeenCalledOnce();
		store.focusLeft();
		expect(release).toHaveBeenCalledOnce();
	});

	it("finds out itself whether a radio's blur left the group, where the blur doesn't say", () => {
		const platform = createFakePlatform({ focusDelivery: "now" });
		const group = fakeElement("group");
		const { store } = setup({}, NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE, platform);
		store.setRootElement(group as object as Element);
		const [first, second] = [vi.fn(), vi.fn()];
		const blurTo = (target: FakeElement) => {
			moveFocus(platform, target);
			store.radioBlurred();
		};
		moveFocus(platform, fakeElement("first", group));
		store.radioFocused(first);

		blurTo(fakeElement("second", group));
		store.radioFocused(second);
		platform.scheduler.advance(10);
		expect(second).not.toHaveBeenCalled();

		blurTo(fakeElement("outside"));
		platform.scheduler.advance(10);
		expect(second).toHaveBeenCalledOnce();
		expect(first).not.toHaveBeenCalled();
	});

	it("finds out that focus left it from an element that isn't a radio", () => {
		const platform = createFakePlatform({ focusDelivery: "now" });
		const group = fakeElement("group");
		const { store } = setup({}, NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE, platform);
		store.setRootElement(group as object as Element);
		const release = vi.fn();
		moveFocus(platform, fakeElement("radio", group));
		store.radioFocused(release);
		moveFocus(platform, fakeElement("other", group));
		store.radioBlurred();
		platform.scheduler.advance(10);
		expect(release).not.toHaveBeenCalled();
		moveFocus(platform, fakeElement("outside"));
		flushSync();
		platform.scheduler.advance(10);
		expect(release).toHaveBeenCalledOnce();
	});

	it("lets go of the field, untouched, when its focused radio takes focus along", () => {
		const platform = createFakePlatform({ focusDelivery: "now" });
		const setTouched = vi.fn();
		const field = { ...NULL_FIELD, setTouched } as FieldRootView;
		const { store } = setup({}, field, NULL_FIELDSET, NULL_LABELABLE, platform);
		const release = vi.fn();
		moveFocus(platform, fakeElement("radio"));
		store.radioFocused(release);
		flushSync();
		expect(release).not.toHaveBeenCalled();
		moveFocus(platform, null);
		flushSync();
		platform.scheduler.advance(10);
		expect(release).toHaveBeenCalledOnce();
		expect(setTouched).not.toHaveBeenCalled();
	});

	it("validates when focus leaves in onBlur mode", () => {
		const commit = vi.fn(async () => {});
		const field = { ...NULL_FIELD, validationMode: "onBlur", commit } as FieldRootView;
		const { store } = setup({ defaultValue: "a" }, field);
		store.focusLeft();
		expect(commit).toHaveBeenCalledWith("a");
	});

	it("keeps its element until another replaces it", () => {
		const { store } = setup();
		const first = element("first");
		const releaseFirst = store.setRootElement(first);
		expect(store.rootElement).toBe(first);
		const second = element("second");
		store.setRootElement(second);
		releaseFirst();
		expect(store.rootElement).toBe(second);
	});

	describe("the forwarded input", () => {
		it("is the checked enabled input, else the first enabled one, and goes on removal", () => {
			const { store } = setup();
			const a = { name: "a" };
			const b = { name: "b" };
			const facts = $state({
				a: { checked: false, disabled: true },
				b: { checked: false, disabled: false },
			});
			const releaseA = store.addInput(a, facts.a);
			expect(store.forwardedInput).toBe(null);
			const releaseB = store.addInput(b, facts.b);
			expect(store.forwardedInput).toBe(b);

			facts.a.disabled = false;
			facts.a.checked = true;
			store.offerInput(a);
			expect(store.forwardedInput).toBe(a);

			releaseA();
			expect(store.forwardedInput).toBe(null);
			releaseB();
		});

		it("falls back to the first enabled input when the value is cleared", () => {
			const { store } = setup({ defaultValue: "b" });
			const a = { name: "a" };
			const b = { name: "b" };
			store.addInput(a, { checked: false, disabled: false });
			store.addInput(b, { checked: true, disabled: false });
			expect(store.forwardedInput).toBe(b);

			store.setValue(null as unknown as string, details());
			flushSync();
			expect(store.forwardedInput).toBe(a);
		});

		it("moves off a forwarded input that is now disabled", () => {
			const { store } = setup();
			const a = { name: "a" };
			const b = { name: "b" };
			const facts = $state({ a: { checked: false, disabled: false } });
			store.addInput(a, facts.a);
			expect(store.forwardedInput).toBe(a);

			facts.a.disabled = true;
			store.addInput(b, { checked: false, disabled: false });
			expect(store.forwardedInput).toBe(b);
		});
	});

	describe("its roving tab stop", () => {
		it("runs right to left in an rtl group, and has no tab stop while disabled", () => {
			const { store, props } = setup({ rtl: true });
			expect(store.roving.rtl).toBe(true);
			props.disabled = true;
			expect(store.roving.tabIndex(0)).toBe(-1);
		});

		it("moves to the checked radio when a radio changes, unless focus is in the group", () => {
			const { store } = setup();
			const collection = store.roving.collection;
			let checked = "c";
			for (const value of ["a", "b", "c"]) {
				collection.register(
					element(value),
					{
						metadata: null,
						facts: () => ({
							label: value,
							hidden: false,
							disabled: false,
							nativelyDisabled: false,
							active: value === checked,
						}),
					},
					collection.createOwner(),
				);
			}
			flushSync();
			store.radioChanged();
			expect(store.roving.highlightedIndex).toBe(2);

			store.radioFocused(() => {});
			checked = "b";
			store.radioChanged();
			expect(store.roving.highlightedIndex).toBe(2);
		});
	});
});
