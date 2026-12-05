// CheckboxGroupStore: its value from defaultValue and its binding, an empty binding, a change and
// its cancel, a form reset, what its field and fieldset give it, and the group as its field's
// control (the submitted values, dirty tracking, the form registration and its state).
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	CheckboxGroupStore,
	type CheckboxGroupStoreProps,
} from "../../../src/components/checkbox-group/index.js";
import {
	type FieldRootView,
	type FieldsetView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";
import { element } from "../../kit/kit-stand-ins.js";

/** CheckboxGroup's props as `$state`, the way the component exposes them, with the binding. */
type Props = CheckboxGroupStoreProps<PlatformTypes> & { value: string[] | undefined };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

const DEFAULTS: MutableProps = {
	value: undefined,
	defaultValue: undefined,
	onValueChange: undefined,
	allValues: undefined,
	disabled: undefined,
};

/** The store as CheckboxGroup builds it, in `field` and `fieldset` when given. */
function setup(
	initial: Partial<MutableProps> = {},
	field: FieldRootView = NULL_FIELD,
	fieldset?: FieldsetView,
) {
	const props = $state<MutableProps>({ ...DEFAULTS, ...initial });
	const store = new CheckboxGroupStore(() => props, {
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		field,
		fieldset: fieldset ?? NULL_FIELDSET,
		labelable: NULL_LABELABLE,
	});
	return { props, store };
}

const DISABLED_FIELDSET = { isNull: false, disabled: true };

describe("CheckboxGroupStore", () => {
	it("is disabled by its Fieldset, and not by an enabled one or none", () => {
		expect(setup({}, NULL_FIELD, DISABLED_FIELDSET).store.disabled).toBe(true);
		expect(setup({}, NULL_FIELD, { isNull: false, disabled: false }).store.disabled).toBe(false);
		expect(setup().store.disabled).toBe(false);
	});

	it("is disabled by its field or its own prop, and says so in its state", () => {
		expect(setup({}, { ...NULL_FIELD, disabled: true }).store.state.disabled).toBe(true);
		expect(setup({ disabled: true }).store.state.disabled).toBe(true);
	});

	it("starts from defaultValue, or an empty array", () => {
		expect(setup().store.value).toEqual([]);
		const { store } = setup({ defaultValue: ["a"] });
		expect(store.value).toEqual(["a"]);
		expect(store.defaultValue).toEqual(["a"]);
	});

	it("calls onValueChange first and commits unless it cancels", () => {
		const onValueChange = vi.fn();
		const { props, store } = setup({ onValueChange });
		expect(store.setValue(["a"], details())).toBe(true);
		expect(props.value).toEqual(["a"]);

		onValueChange.mockImplementation((_value: string[], d: { cancel(): void }) => d.cancel());
		expect(store.setValue(["a", "b"], details())).toBe(false);
		expect(store.value).toEqual(["a"]);
	});

	describe("an empty binding", () => {
		it("empties when a value the parent gave becomes undefined", () => {
			const { props, store } = setup({ value: ["a"] });
			props.value = undefined;
			expect(store.value).toEqual([]);
		});

		it("keeps its own value when a binding it wrote to is dropped", () => {
			const { props, store } = setup();
			store.setValue(["a"], details());
			props.value = undefined;
			expect(store.value).toEqual(["a"]);
		});

		it("hands the binding an array of its own, never the shared empty one", () => {
			const { props, store } = setup({ value: ["a"] });
			store.setValue([], details());
			expect(props.value).toEqual([]);
			expect(Object.isFrozen(props.value)).toBe(false);
		});

		it("keeps the array it wrote while the binding holds the same items", () => {
			const { props, store } = setup();
			const written = ["a", "b"];
			store.setValue(written, details());
			props.value = ["a", "b"];
			expect(store.value).toBe(written);
		});
	});

	it("resets to defaultValue without calling onValueChange, and resets its field link", () => {
		const onValueChange = vi.fn();
		const { field } = fieldStandIn();
		const { store } = setup({ defaultValue: ["a"], onValueChange }, field);
		store.setValue(["a", "b"], details());
		onValueChange.mockClear();

		expect(store.reset()).toBe(true);

		expect(store.value).toEqual(["a"]);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(field.reset).toHaveBeenCalledExactlyOnceWith(["a"]);
	});

	describe("as its field's control", () => {
		it("submits only the values whose inputs the field would submit", () => {
			const field = { ...NULL_FIELD, submittedInputValues: () => new Set(["b"]) } as FieldRootView;
			const { store } = setup({ defaultValue: ["a", "b"] }, field);
			expect(store.formValue()).toEqual(["b"]);
			expect(store.link.getFormValue?.()).toEqual(["b"]);
		});

		it("compares values item by item for dirty tracking, a missing baseline as empty", () => {
			const { store } = setup();
			const sameValue = store.link.sameValue!;
			expect(sameValue(["a"], ["a"])).toBe(true);
			expect(sameValue(["a", "b"], ["b", "a"])).toBe(false);
			expect(sameValue([], null)).toBe(true);
		});

		it("registers with its form only under a field name", () => {
			const { store } = setup();
			expect(store.link.formField).toBe(false);
			const named = setup({}, { ...NULL_FIELD, name: "fruits" } as FieldRootView).store;
			expect(named.link.formField).toBe(true);
		});

		it("is filled while it holds a value, and has no name of its own", () => {
			const { store } = setup({ defaultValue: ["a"] });
			expect(store.link.filled).toBe(true);
			expect(store.link.name).toBe(undefined);
			store.setValue([], details());
			expect(store.link.filled).toBe(false);
		});

		it("is focused through the control its field gives", () => {
			const control = element("checkbox");
			const field = { ...NULL_FIELD, inputControl: () => control } as FieldRootView;
			const { store } = setup({}, field);
			expect(store.link.element).toBe(control);
		});

		it("attaches to its field once connected", () => {
			const { field } = fieldStandIn({ name: "fruits" });
			const { store } = setup({}, field);
			root(() => store.connect());
			flushSync();
			expect(field.registerControl).toHaveBeenCalledExactlyOnceWith(store.link, store.link);
			expect(store.field).toBe(field);
		});
	});
});
