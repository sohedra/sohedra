// CheckboxStore: a change, a press and a state its input shows, with their refusals, the mixed
// state, its value and name, a reset, what its field, fieldset and Field.Item give it, a blur, its
// labels, and its part in a group and as a group's parent checkbox.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	CheckboxGroupStore,
	type CheckboxGroupStoreProps,
} from "../../../src/components/checkbox-group/index.js";
import {
	type CheckboxRootChangeEventDetails,
	CheckboxStore,
	type CheckboxStoreProps,
} from "../../../src/components/checkbox/index.js";
import {
	type FieldRootView,
	type LabelableView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { root, track } from "../../kit/kit-effects.svelte.js";
import { element } from "../../kit/kit-stand-ins.js";

/** Checkbox.Root's props as `$state`, the way the component exposes them, with the binding. */
type Props = CheckboxStoreProps<PlatformTypes> & { checked: boolean | undefined };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };
type GroupProps = CheckboxGroupStoreProps<PlatformTypes> & { value: string[] | undefined };
type MutableGroupProps = { -readonly [K in keyof GroupProps]: GroupProps[K] };

const DEFAULTS: MutableProps = {
	checked: undefined,
	defaultChecked: undefined,
	onCheckedChange: undefined,
	disabled: undefined,
	readOnly: undefined,
	required: undefined,
	indeterminate: undefined,
	name: undefined,
	value: undefined,
	parent: undefined,
	uncheckedValue: undefined,
};

/** A CheckboxGroup's store over `$state` props, as CheckboxGroup builds it. */
function createGroup(initial: Partial<MutableGroupProps> = {}) {
	const props = $state<MutableGroupProps>({
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		allValues: undefined,
		disabled: undefined,
		...initial,
	});
	const group = new CheckboxGroupStore(() => props, {
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		field: NULL_FIELD,
		fieldset: NULL_FIELDSET,
		labelable: NULL_LABELABLE,
	});
	return { props, group };
}

/** The store as Checkbox.Root builds it, in `deps.group`, field, fieldset and Field.Item if given. */
function setup(
	initial: Partial<MutableProps> = {},
	deps: {
		group?: CheckboxGroupStore | null;
		field?: FieldRootView;
		fieldset?: { isNull: boolean; disabled: boolean };
		itemDisabled?: boolean;
		labelable?: LabelableView;
		inputId?: string;
	} = {},
) {
	const onCheckedChange = vi.fn();
	const props = $state<MutableProps>({ ...DEFAULTS, onCheckedChange, ...initial });
	const store = new CheckboxStore(() => props, {
		checked: bound(
			() => props.checked,
			(next) => (props.checked = next),
		),
		field: deps.field ?? NULL_FIELD,
		fieldset: deps.fieldset ?? NULL_FIELDSET,
		fieldItem: { disabled: deps.itemDisabled ?? false },
		group: deps.group ?? null,
		labelable: deps.labelable ?? NULL_LABELABLE,
		inputId: deps.inputId,
	});
	return { store, props, onCheckedChange };
}

/** A field that records what the checkbox tells it. */
function recordingField(validationMode: FieldRootView["validationMode"] = "onSubmit") {
	return {
		...NULL_FIELD,
		isNull: false,
		validationMode,
		setTouched: vi.fn(),
		blur: vi.fn(),
		commit: vi.fn(async () => {}),
	} satisfies FieldRootView;
}

/** The value `onCheckedChange` was proposed. */
const proposed = (onCheckedChange: ReturnType<typeof vi.fn>) => onCheckedChange.mock.calls[0]?.[0];

const cancel = (_checked: boolean, d: CheckboxRootChangeEventDetails<PlatformTypes>) => d.cancel();

describe("CheckboxStore", () => {
	it("applies the defaults", () => {
		const { store } = setup();
		expect(store.checked).toBe(false);
		expect(store.state).toEqual({
			...NULL_FIELD.state,
			checked: false,
			disabled: false,
			readOnly: false,
			required: false,
			indeterminate: false,
		});
	});

	describe("setChecked", () => {
		it("calls onCheckedChange first and commits unless it cancels", () => {
			const onCheckedChange = vi.fn(cancel);
			const { store, props } = setup({ onCheckedChange });
			expect(store.setChecked(true, details())).toBe(false);
			expect(store.checked).toBe(false);

			onCheckedChange.mockImplementation(() => {});
			expect(store.setChecked(true, details())).toBe(true);
			expect(props.checked).toBe(true);
		});

		it.each([["disabled"], ["readOnly"]] as const)("refuses a change when %s", (key) => {
			const { store, props, onCheckedChange } = setup({ [key]: true });
			expect(store.setChecked(true, details())).toBe(false);
			expect(onCheckedChange).not.toHaveBeenCalled();
			expect(store.checked).toBe(false);
			expect(props.checked).toBe(false);
		});

		it("still changes when it is interactive", () => {
			const { store, props, onCheckedChange } = setup();
			expect(store.setChecked(true, details())).toBe(true);
			expect(onCheckedChange).toHaveBeenCalledTimes(1);
			expect(store.checked).toBe(true);
			expect(props.checked).toBe(true);
		});
	});

	describe("toggle", () => {
		it("proposes checked when unchecked", () => {
			const { store, props, onCheckedChange } = setup();
			expect(store.toggle(details())).toBe(true);
			expect(proposed(onCheckedChange)).toBe(true);
			expect(props.checked).toBe(true);
		});

		it("proposes unchecked when checked", () => {
			const { store, props, onCheckedChange } = setup({ defaultChecked: true });
			expect(store.toggle(details())).toBe(true);
			expect(proposed(onCheckedChange)).toBe(false);
			expect(props.checked).toBe(false);
		});

		it.each([
			[false, true],
			[true, false],
		])("proposes the opposite of the state under indeterminate (checked %s → %s)", (now, next) => {
			const { store, onCheckedChange } = setup({ indeterminate: true, defaultChecked: now });
			expect(store.toggle(details())).toBe(true);
			expect(proposed(onCheckedChange)).toBe(next);
			expect(store.checked).toBe(next);
			expect(store.state.indeterminate).toBe(true);
		});

		it("returns false and changes nothing when a callback cancels", () => {
			const { store, props } = setup({ onCheckedChange: cancel });
			expect(store.toggle(details())).toBe(false);
			expect(props.checked).toBe(false);
		});

		it.each([["disabled"], ["readOnly"]] as const)("refuses a press when %s", (key) => {
			const { store, props, onCheckedChange } = setup({ [key]: true });
			expect(store.toggle(details())).toBe(false);
			expect(onCheckedChange).not.toHaveBeenCalled();
			expect(props.checked).toBe(false);
		});
	});

	// The platform's input shows a checked state set from outside the checkbox (autofill, a
	// script), or reports the checkbox's own state back after a change.
	describe("inputChecked", () => {
		it("takes the checkbox's own state shown back as no change", () => {
			const { store, onCheckedChange } = setup({ defaultChecked: true });
			expect(store.inputChecked(true, details(REASONS.none, "change"))).toBe(true);
			expect(onCheckedChange).not.toHaveBeenCalled();
		});

		it("proposes another state through onCheckedChange", () => {
			const { store, props, onCheckedChange } = setup();
			const d = details(REASONS.none, "change");
			expect(store.inputChecked(true, d)).toBe(true);
			expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true, d);
			expect(props.checked).toBe(true);
		});

		it("refuses another state while read-only, so the input shows its own again", () => {
			const { store, onCheckedChange } = setup({ readOnly: true });
			expect(store.inputChecked(true, details(REASONS.none, "change"))).toBe(false);
			expect(onCheckedChange).not.toHaveBeenCalled();
		});
	});

	it("keeps `indeterminate` over the checked state", () => {
		const { store } = setup({ indeterminate: true, checked: true });
		expect(store.state.checked).toBe(true);
		expect(store.state.indeterminate).toBe(true);
	});

	it("takes its value from its name, and its name from the field", () => {
		const { store, props } = setup({ name: "terms" });
		expect(store.value).toBe("terms");
		props.value = "yes";
		expect(store.value).toBe("yes");
		expect(store.inputValue).toBe("yes");
	});

	it("submits under the field's name over its own", () => {
		const { store } = setup({ name: "own" }, { field: { ...NULL_FIELD, name: "field" } });
		expect(store.name).toBe("field");
		expect(store.inputName).toBe("field");
	});

	it("submits uncheckedValue only while unchecked, named and outside a group", () => {
		const { store } = setup({ name: "terms", uncheckedValue: "off" });
		expect(store.submitsUncheckedValue).toBe(true);
		store.setChecked(true, details());
		expect(store.submitsUncheckedValue).toBe(false);

		const { group } = createGroup();
		const grouped = setup({ name: "a", uncheckedValue: "off" }, { group }).store;
		expect(grouped.submitsUncheckedValue).toBe(false);
	});

	it("resets to defaultChecked without calling onCheckedChange", () => {
		const { store, onCheckedChange } = setup({ defaultChecked: false, checked: true });
		expect(store.reset()).toBe(true);
		expect(store.checked).toBe(false);
		expect(onCheckedChange).not.toHaveBeenCalled();
	});

	describe("in a field, fieldset or Field.Item", () => {
		it("is disabled by its Fieldset, and not by an enabled one or none", () => {
			const disabled = { isNull: false, disabled: true };
			expect(setup({}, { fieldset: disabled }).store.disabled).toBe(true);
			expect(setup({}, { fieldset: { isNull: false, disabled: false } }).store.disabled).toBe(
				false,
			);
			expect(setup().store.disabled).toBe(false);
		});

		it("is disabled by its Field.Item", () => {
			const { store } = setup({}, { itemDisabled: true });
			expect(store.disabled).toBe(true);
		});

		it("is disabled by its field", () => {
			const { store } = setup({}, { field: { ...NULL_FIELD, isNull: false, disabled: true } });
			expect(store.disabled).toBe(true);
			expect(store.interactive).toBe(false);
		});

		it("is its own hidden input's field link, and validates its checked state", () => {
			const { store } = setup({ defaultChecked: true });
			expect(store.inputOwner).toBe(store.link);
			expect(store.validationValue).toBe(true);
			expect(store.inputRegistration.value).toBe(undefined);
		});

		it("touches its field and validates the checked state on blur in onBlur mode", () => {
			const field = recordingField("onBlur");
			const { store } = setup({ checked: true }, { field });
			store.focusOut();
			expect(field.setTouched).toHaveBeenCalledExactlyOnceWith(true);
			expect(field.blur).toHaveBeenCalledExactlyOnceWith(store.link);
			expect(field.commit).toHaveBeenCalledExactlyOnceWith(true);
		});

		it("points the hidden input's registration at its own element", () => {
			const { store } = setup();
			const checkbox = element("checkbox");
			store.link.attachElement(checkbox);
			expect(store.inputRegistration.control).toBe(checkbox);
		});
	});

	describe("its labels", () => {
		it("is named by its labelable's label, unless it names itself", () => {
			const labelable = { ...NULL_LABELABLE, labelId: "label" } as LabelableView;
			const { store, props } = setup({}, { labelable });
			expect(store.labels.value).toBe("label");

			props.labelledBy = "own";
			expect(store.labels.value).toBe("own");
		});

		it("names the hidden input a native label points at, until the platform looks for it", () => {
			const { store, props } = setup({ id: "terms" }, { inputId: "generated" });
			root(() => store.connect());
			flushSync();
			expect(store.controlId.value).toBe("terms");
			expect(store.labels.value).toBe("terms");

			store.labels.setFallback("terms-label");
			expect(store.labels.value).toBe("terms-label");

			props.nativeButton = true;
			expect(store.labels.value).toBe(undefined);
		});

		it("takes the generated id when its id is empty", () => {
			const { store } = setup({ id: "" }, { inputId: "generated" });
			root(() => store.connect());
			flushSync();
			expect(store.controlId.value).toBe("generated");
		});
	});

	describe("in a group", () => {
		it("is checked while the group's value holds its value, and updates the group", () => {
			const onValueChange = vi.fn();
			const { group } = createGroup({ defaultValue: ["a"], onValueChange });
			const a = setup({ value: "a" }, { group }).store;
			const b = setup({ value: "b" }, { group }).store;
			expect(a.checked).toBe(true);
			expect(b.checked).toBe(false);

			expect(b.setChecked(true, details())).toBe(true);
			expect(group.value).toEqual(["a", "b"]);
			expect(onValueChange).toHaveBeenCalledWith(["a", "b"], expect.anything());

			expect(a.setChecked(false, details())).toBe(true);
			expect(group.value).toEqual(["b"]);
		});

		it("leaves the group alone when onCheckedChange or onValueChange cancels", () => {
			const { group, props } = createGroup({ onValueChange: (_value, d) => d.cancel() });
			const a = setup({ value: "a" }, { group }).store;
			expect(a.setChecked(true, details())).toBe(false);
			expect(group.value).toEqual([]);

			props.onValueChange = undefined;
			const b = setup({ value: "b", onCheckedChange: cancel }, { group }).store;
			expect(b.setChecked(true, details())).toBe(false);
			expect(group.value).toEqual([]);
		});

		it("renders the input value only while checked", () => {
			const { group } = createGroup();
			const a = setup({ value: "a" }, { group }).store;
			expect(a.inputValue).toBe("");
			a.setChecked(true, details());
			expect(a.inputValue).toBe("a");
		});

		it("resets the group to its defaultValue", () => {
			const { group } = createGroup({ defaultValue: ["a"] });
			const b = setup({ value: "b" }, { group }).store;
			b.setChecked(true, details());
			expect(group.value).toEqual(["a", "b"]);
			b.reset();
			expect(group.value).toEqual(["a"]);
			expect(b.defaultChecked).toBe(false);
		});

		it("is disabled by its group", () => {
			const { group } = createGroup({ disabled: true });
			expect(setup({ value: "a" }, { group }).store.disabled).toBe(true);
		});

		it("registers its input under the group's link with its value, and validates the group's value", () => {
			const { group } = createGroup({ defaultValue: ["a"] });
			const { store } = setup({ value: "a" }, { group });
			expect(store.inputOwner).toBe(group.link);
			expect(store.inputRegistration.value).toBe("a");
			expect(store.validationValue).toEqual(["a"]);
			expect(store.group).toBe(group);
		});

		it("takes no control id of a labelable it shares with its group, but one of its own Field.Item", () => {
			const { group } = createGroup();
			expect(setup({ value: "a" }, { group }).store.ownsControlId).toBe(false);
			const item = { ...NULL_LABELABLE, labelId: "item" } as LabelableView;
			expect(setup({ value: "a" }, { group, labelable: item }).store.ownsControlId).toBe(true);
		});

		it("follows its own checked state when it has no value", () => {
			const { group } = createGroup();
			const { store, props } = setup({}, { group });
			expect(store.setChecked(true, details())).toBe(true);
			expect(props.checked).toBe(true);
			expect(group.value).toEqual([]);
		});
	});

	describe("as a parent checkbox", () => {
		it("is checked when every value is, and mixed when some are", () => {
			const { group, props } = createGroup({ value: [], allValues: ["a", "b"] });
			const parent = setup({ parent: true }, { group }).store;
			expect(parent.state.checked).toBe(false);
			expect(parent.state.indeterminate).toBe(false);
			expect(parent.inputName).toBe(undefined);

			props.value = ["a"];
			expect(parent.state.indeterminate).toBe(true);

			props.value = ["a", "b"];
			expect(parent.state.checked).toBe(true);
			expect(parent.state.indeterminate).toBe(false);
		});

		it("ticks every child, then none", () => {
			const { group } = createGroup({ allValues: ["a", "b"] });
			const parent = setup({ parent: true }, { group }).store;
			parent.setChecked(true, details());
			expect(group.value).toEqual(["a", "b"]);
			parent.setChecked(false, details());
			expect(group.value).toEqual([]);
		});

		it("cycles mixed → all → none → mixed after a child changed", () => {
			const { group } = createGroup({ allValues: ["a", "b", "c"] });
			const parent = setup({ parent: true }, { group }).store;
			const a = setup({ value: "a" }, { group }).store;
			a.setChecked(true, details());
			expect(group.value).toEqual(["a"]);

			parent.setChecked(true, details());
			expect(group.value).toEqual(["a", "b", "c"]);
			parent.setChecked(false, details());
			expect(group.value).toEqual([]);
			parent.setChecked(true, details());
			expect(group.value).toEqual(["a"]);
		});

		it("starts the cycle again from the value while its own indeterminate is forced", () => {
			const { group } = createGroup({ allValues: ["a", "b", "c"] });
			const { store: parent, props } = setup({ parent: true }, { group });
			setup({ value: "a" }, { group }).store.setChecked(true, details());
			parent.setChecked(true, details());
			parent.setChecked(false, details());
			expect(group.value).toEqual([]);

			props.indeterminate = true;
			parent.setChecked(true, details());

			expect(group.value).toEqual(["a", "b", "c"]);
		});

		it("proposes checked when mixed, which then ticks every child", () => {
			const { group } = createGroup({ defaultValue: ["a"], allValues: ["a", "b"] });
			const { store, onCheckedChange } = setup({ parent: true }, { group });
			expect(store.state.indeterminate).toBe(true);
			expect(store.checked).toBe(false);
			expect(store.toggle(details())).toBe(true);
			expect(proposed(onCheckedChange)).toBe(true);
			expect(group.value).toEqual(["a", "b"]);
		});

		it("has no input owner, and names the children whose ids they report", () => {
			const { group } = createGroup({ allValues: ["a", "b"] });
			const parent = setup({ parent: true }, { group }).store;
			const a = setup({ value: "a" }, { group }).store;
			expect(parent.inputOwner).toBe(null);
			expect(parent.ariaControls).toBe(undefined);

			root(() => {
				parent.connect();
				a.connect();
			});
			flushSync();
			const release = a.renderedId.claim({}, "child-a");
			expect(parent.ariaControls).toBe("child-a");
			parent.renderedId.claim({}, "parent");
			expect(parent.ariaControls).toBe("child-a");

			release();
			expect(parent.ariaControls).toBe(undefined);
		});

		it("never names its own element among the children it controls", () => {
			const { group } = createGroup({ allValues: ["a", "b"] });
			const parent = setup({ parent: true, value: "a" }, { group }).store;
			root(() => parent.connect());
			flushSync();
			parent.renderedId.claim({}, "parent");
			expect(parent.ariaControls).toBe(undefined);
		});

		it("leaves a child's disabled state for the cycle to keep it", () => {
			const { group } = createGroup({ allValues: ["a", "b"] });
			const parent = setup({ parent: true }, { group }).store;
			const a = setup({ value: "a", disabled: true }, { group }).store;
			root(() => a.connect());
			flushSync();

			parent.setChecked(true, details());

			expect(group.value).toEqual(["b"]);
		});
	});

	describe("reactivity", () => {
		it("never tracks onCheckedChange", () => {
			const { store, props } = setup({ onCheckedChange: () => {} });
			const effect = track(() => store.state);
			props.onCheckedChange = () => {};
			flushSync();
			expect(effect.runs.length).toBe(1);
		});
	});
});
