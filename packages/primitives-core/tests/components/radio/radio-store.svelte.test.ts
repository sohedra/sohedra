// RadioStore: checked from its group's value, a click on its input and its refusals, the states it
// adds to its group's, a form reset, the focus it gives its field, the input its group forwards,
// its labels, and which radio holds the group's tab stop, before and after the radios register.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { RadioGroupStore } from "../../../src/components/radio-group/index.js";
import { RadioStore } from "../../../src/components/radio/index.js";
import {
	type FieldRootView,
	type LabelableView,
	NULL_FIELD,
	NULL_FIELD_ITEM,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import { bound, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";
import { element } from "../../kit/kit-stand-ins.js";

type RadioProps = {
	value: string;
	disabled: boolean | undefined;
	readOnly: boolean | undefined;
	required: boolean | undefined;
	id?: string;
	nativeButton?: boolean;
	labelledBy?: string;
};

/**
 * A connected group of radios with these values, as RadioGroup and Radio.Root build them, in
 * `field` when given. Each radio's element registers in document order with `register()`.
 */
function setup(
	values: string[] = ["a"],
	groupProps: { defaultValue?: string; disabled?: boolean; readOnly?: boolean } = {},
	options: { field?: FieldRootView; labelable?: LabelableView } = {},
) {
	const field = options.field ?? NULL_FIELD;
	const elements = values.map((value) => element(value));
	const platform = createFakePlatform({
		order: { compare: (a, b) => elements.indexOf(a as Element) - elements.indexOf(b as Element) },
	});
	const onValueChange = vi.fn();
	const group$ = $state({ ...groupProps });
	const groupState = $state({ value: undefined as string | null | undefined });
	const radioProps = $state<RadioProps[]>(
		values.map((value) => ({
			value,
			disabled: undefined,
			readOnly: undefined,
			required: undefined,
		})),
	);
	let group!: RadioGroupStore<FakeTypes, string>;
	let radios!: RadioStore<FakeTypes, string>[];
	root(() => {
		group = new RadioGroupStore<FakeTypes, string>(
			() => ({
				defaultValue: group$.defaultValue,
				onValueChange,
				disabled: group$.disabled,
				readOnly: group$.readOnly,
				required: undefined,
				name: "fruit",
				form: undefined,
				direction: "ltr",
			}),
			{
				value: bound(
					() => groupState.value,
					(next) => (groupState.value = next),
				),
				field,
				fieldset: NULL_FIELDSET,
				labelable: NULL_LABELABLE,
				order: platform.order,
			},
		);
		group.connect();
		group.roving.connect();
		radios = radioProps.map((props) => {
			const radio = new RadioStore<FakeTypes, string>(() => props, {
				field,
				fieldItem: { disabled: false },
				group: group as unknown as RadioGroupStore<FakeTypes>,
				labelable: options.labelable ?? NULL_LABELABLE,
				inputId: `${props.value}-input`,
			});
			radio.connect();
			return radio;
		});
	});
	flushSync();
	/** Registers every radio's element, as each Radio.Root does once mounted. */
	function register() {
		radios.forEach((radio, index) =>
			radio.entry!.register(elements[index]!, () => ({
				label: radio.inputValue ?? "",
				disabled: radio.disabled,
				hidden: false,
				nativelyDisabled: false,
				active: radio.active,
			})),
		);
		flushSync();
	}
	return {
		group,
		radios,
		radio: radios[0]!,
		radioProps: radioProps[0]!,
		allProps: radioProps,
		group$,
		onValueChange,
		register,
	};
}

/** A field that records what a radio tells it. */
function recordingField() {
	return {
		...NULL_FIELD,
		isNull: false,
		setTouched: vi.fn(),
		focus: vi.fn(),
		blur: vi.fn(),
	} satisfies FieldRootView;
}

describe("RadioStore", () => {
	it("is checked while its group's value is its own", () => {
		const { group, radio } = setup(["a"], { defaultValue: "a" });
		expect(radio.checked).toBe(true);
		expect(radio.defaultChecked).toBe(true);
		expect(group.setValue("b", details())).toBe(true);
		expect(group.checkedValue).toBe("b");
		expect(radio.checked).toBe(false);
		expect(radio.name).toBe("fruit");
		expect(radio.inputValue).toBe("a");
	});

	describe("a click on its input", () => {
		it("selects it and touches the field", () => {
			const field = recordingField();
			const { group, radio, onValueChange } = setup(["a"], {}, { field });
			expect(radio.setChecked(true, details())).toBe(true);
			expect(onValueChange).toHaveBeenCalledWith("a", expect.anything());
			expect(group.checkedValue).toBe("a");
			expect(field.setTouched).toHaveBeenCalledWith(true);
		});

		it("changes nothing when it is checked already", () => {
			const { radio, onValueChange } = setup(["a"], { defaultValue: "a" });
			expect(radio.setChecked(true, details())).toBe(true);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("is refused while disabled or read-only, or when canceled", () => {
			expect(setup(["a"], { disabled: true }).radio.setChecked(true, details())).toBe(false);
			expect(setup(["a"], { readOnly: true }).radio.setChecked(true, details())).toBe(false);
			const { radio, onValueChange, group } = setup();
			onValueChange.mockImplementation((_value: string, d: { cancel(): void }) => d.cancel());
			expect(radio.setChecked(true, details())).toBe(false);
			expect(group.checkedValue).toBe(undefined);
		});

		it("is refused while only the radio itself is read-only", () => {
			const { radio, radioProps, onValueChange } = setup();
			radioProps.readOnly = true;
			expect(radio.setChecked(true, details())).toBe(false);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("takes its own state shown back as no change, and another through setChecked", () => {
			const { radio, onValueChange } = setup(["a"], { defaultValue: "a" });
			expect(radio.inputChecked(true, details(REASONS.none, "change"))).toBe(true);
			expect(radio.inputChecked(false, details(REASONS.none, "change"))).toBe(false);
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	it("adds its group's disabled, read-only and required states to its own", () => {
		const { radio, radioProps } = setup(["a"], { readOnly: true });
		expect(radio.state.readOnly).toBe(true);
		expect(radio.state.disabled).toBe(false);
		radioProps.disabled = true;
		expect(radio.state.disabled).toBe(true);
	});

	it("resets its group to its defaultValue", () => {
		const { group, radios } = setup(["a", "b"], { defaultValue: "a" });
		radios[1]!.setChecked(true, details());
		expect(group.checkedValue).toBe("b");
		expect(radios[1]!.reset()).toBe(true);
		expect(group.checkedValue).toBe("a");
	});

	describe("its focus", () => {
		it("hands its group the field focus it holds, and selects itself after an arrow key", () => {
			const { group, radio } = setup();
			expect(radio.focusIn(false)).toBe(false);

			group.arrowKeyDown();
			expect(radio.focusIn(false)).toBe(true);
			expect(group.selectOnFocus).toBe(false);
		});

		it("doesn't select itself after an arrow key when the focus was prevented or it is read-only", () => {
			const { group, radio, radioProps } = setup();
			group.arrowKeyDown();
			expect(radio.focusIn(true)).toBe(false);
			radioProps.readOnly = true;
			expect(radio.focusIn(false)).toBe(false);
		});

		it("leaves its field's focus to its group when it loses focus", () => {
			const field = recordingField();
			const { radio } = setup(["a"], {}, { field });
			radio.focusOut();
			expect(field.blur).not.toHaveBeenCalled();
		});
	});

	describe("its input", () => {
		it("is registered under its group's link with its value, and focuses the radio", () => {
			const { group, radio } = setup();
			const control = element("radio-a");
			radio.link.attachElement(control);
			expect(radio.inputOwner).toBe(group.link);
			expect(radio.inputRegistration.value).toBe("a");
			expect(radio.inputRegistration.control).toBe(control);
			expect(radio.reportsInvalid).toBe(true);
			expect(radio.group).toBe(group);
			expect(radio.form).toBe(undefined);
		});

		it("is forwarded by its group once checked, and no longer once released", () => {
			const { group, radios } = setup(["a", "b"]);
			const inputA = element("input-a");
			const inputB = element("input-b");
			const releaseA = radios[0]!.addInput(inputA)!;
			radios[1]!.addInput(inputB);
			expect(group.forwardedInput).toBe(inputA);

			radios[1]!.setChecked(true, details());
			flushSync();
			expect(group.forwardedInput).toBe(inputB);

			releaseA();
			expect(group.forwardedInput).toBe(inputB);
		});
	});

	describe("its labels", () => {
		it("is named by its labelable's label, unless it names itself", () => {
			const labelable = { ...NULL_LABELABLE, labelId: "label" } as LabelableView;
			const { radio, radioProps } = setup(["a"], {}, { labelable });
			expect(radio.labels.value).toBe("label");
			radioProps.labelledBy = "own";
			expect(radio.labels.value).toBe("own");
		});

		it("names the hidden input a native label points at, unless it is a native button", () => {
			const { radio, radioProps } = setup();
			expect(radio.controlId.value).toBe("a-input");
			expect(radio.labels.value).toBe("a-input");
			radioProps.nativeButton = true;
			expect(radio.labels.value).toBe(undefined);
		});
	});

	describe("the tab stop", () => {
		it("is the group's active item only while checked, read-only or disabled", () => {
			const { radios, allProps } = setup(["a", "b"], { defaultValue: "b" });
			const b = radios[1]!;
			expect(b.active).toBe(true);
			allProps[1]!.readOnly = true;
			expect(b.active).toBe(true);
			allProps[1]!.disabled = true;
			expect(b.active).toBe(true);
			expect(radios[0]!.active).toBe(false);
		});

		it("gives no radio a tab stop while the group is disabled", () => {
			const { group, group$ } = setup();
			expect(group.roving.tabIndex(0)).toBe(0);
			group$.disabled = true;
			expect(group.roving.tabIndex(0)).toBe(-1);
		});

		it("moves to a radio that becomes checked and enabled after mount, unless focus is in the group", () => {
			const { group, allProps, register } = setup(["a", "b"]);
			// The radio's index in the group's roving tab stop.
			const index = 1;
			register();
			expect(group.roving.highlightedIndex).toBe(0);

			group.setValue("b", details());
			flushSync();
			expect(group.roving.highlightedIndex).toBe(index);

			group.roving.highlight(0);
			group.radioFocused(() => {});
			allProps[1]!.disabled = true;
			flushSync();
			allProps[1]!.disabled = false;
			flushSync();
			expect(group.roving.highlightedIndex).toBe(0);
		});

		it("leaves the checked radio once it is disabled, and comes back once it is enabled", () => {
			const { group, allProps, register } = setup(["a", "b"], { defaultValue: "b" });
			register();
			expect(group.roving.highlightedIndex).toBe(1);

			allProps[1]!.disabled = true;
			flushSync();
			expect(group.roving.highlightedIndex).toBe(0);

			allProps[1]!.disabled = false;
			flushSync();
			expect(group.roving.highlightedIndex).toBe(1);
		});

		it("stays on the checked radio while every radio is disabled", () => {
			const { group, allProps, register } = setup(["a", "b"], { defaultValue: "b" });
			allProps[0]!.disabled = true;
			allProps[1]!.disabled = true;
			register();
			expect(group.roving.highlightedIndex).toBe(1);
		});

		it("is guessed before the radio registers: the checked radio, else the first enabled", () => {
			expect(setup(["b"], { defaultValue: "b" }).radio.tabIndex).toBe(0);
			expect(setup(["b"], { defaultValue: "a" }).radio.tabIndex).toBe(-1);
			// Each setup builds its own group, so the radio is the first one rendered in it.
			expect(setup(["b"]).radio.tabIndex).toBe(0);
			const { radio, group$ } = setup(["b"]);
			group$.disabled = true;
			expect(radio.tabIndex).toBe(-1);
		});

		it("is guessed on the first enabled radio of several before they register", () => {
			const { radios } = setup(["a", "b"]);
			expect(radios.map((radio) => radio.tabIndex)).toEqual([0, -1]);
		});

		it("follows the group's roving tab stop once the radios register", () => {
			const { radios, register, group } = setup(["a", "b"]);
			register();
			expect(radios.map((radio) => radio.tabIndex)).toEqual([0, -1]);
			group.roving.highlight(1);
			expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, 0]);
		});
	});

	describe("outside a group", () => {
		/** A Radio.Root with no RadioGroup around it, in `field`. */
		function alone(value: string, field: FieldRootView = NULL_FIELD) {
			const props = $state<RadioProps>({
				value,
				disabled: undefined,
				readOnly: undefined,
				required: undefined,
			});
			const radio = new RadioStore<FakeTypes, string>(() => props, {
				field,
				fieldItem: NULL_FIELD_ITEM,
				group: null,
				labelable: NULL_LABELABLE,
			});
			return { radio, props };
		}

		it("is checked only when its value is empty, and holds no tab stop", () => {
			expect(alone("").radio.checked).toBe(true);
			expect(alone("").radio.defaultChecked).toBe(true);
			expect(alone("a").radio.checked).toBe(false);
			expect(alone("a").radio.tabIndex).toBe(-1);
			expect(alone("a").radio.entry).toBe(null);
		});

		it("refuses a click, and has no input owner, name or forwarded input", () => {
			const { radio } = alone("a");
			expect(radio.setChecked(true, details())).toBe(false);
			expect(radio.inputOwner).toBe(null);
			expect(radio.name).toBe(undefined);
			expect(radio.addInput(element("input"))).toBe(undefined);
			expect(radio.reportsInvalid).toBe(false);
			expect(radio.reset()).toBe(true);
		});

		it("lets go of its own field focus when it loses focus, and never selects itself on focus", () => {
			const field = recordingField();
			const { radio } = alone("a", field);
			expect(radio.focusIn(false)).toBe(false);
			radio.focusOut();
			expect(field.blur).toHaveBeenCalledExactlyOnceWith(radio.link);
		});
	});
});
