import type {
	CheckboxIndicatorState,
	CheckboxRootChangeEventDetails as PlatformCheckboxRootChangeEventDetails,
	CheckboxRootChangeEventReason,
	CheckboxRootState,
} from "@sohedra/primitives-core/checkbox";
import type { HTMLAttributes } from "svelte/elements";

import type {
	NonNativeButtonProps,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";

export type { CheckboxIndicatorState, CheckboxRootChangeEventReason, CheckboxRootState };

/** The details of a checked change: why and how it happened, and `cancel()` to refuse it. */
export type CheckboxRootChangeEventDetails = PlatformCheckboxRootChangeEventDetails<WebTypes>;

/** The props of Checkbox.Root. */
export interface CheckboxRootProps
	extends
		NonNativeButtonProps,
		Omit<
			SohedraComponentProps<HTMLAttributes<HTMLSpanElement>, CheckboxRootState>,
			"onchange" | "value"
		> {
	/**
	 * The id of the input element.
	 *
	 * When `nativeButton` is `true`, the id is applied to the root element.
	 */
	id?: string | undefined;
	/** Identifies the field when a form is submitted. */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the hidden input.
	 * Useful when the checkbox is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * Whether the checkbox is currently ticked (`bind:checked`).
	 *
	 * To render an uncontrolled checkbox, use the `defaultChecked` prop instead.
	 */
	checked?: boolean | undefined;
	/**
	 * Whether the checkbox is initially ticked.
	 *
	 * To render a controlled checkbox, use the `checked` prop instead.
	 * @default false
	 */
	defaultChecked?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Event handler called when the checkbox is ticked or unticked: by the user, or by autofill or
	 * a script that sets the hidden input's `checked` and sends `input` or `change`. `cancel()`
	 * keeps the old state, and sets the hidden input back.
	 */
	onCheckedChange?:
		| ((checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the user should be unable to tick or untick the checkbox.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Whether the user must tick the checkbox before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the checkbox is in a mixed state: neither ticked, nor unticked.
	 * @default false
	 */
	indeterminate?: boolean | undefined;
	/** The hidden `<input>` element (`bind:inputRef`). */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * Whether the checkbox controls a group of child checkboxes.
	 *
	 * Must be used in a Checkbox Group.
	 * @default false
	 */
	parent?: boolean | undefined;
	/**
	 * The value submitted with the form when the checkbox is unchecked.
	 * By default, unchecked checkboxes do not submit any value, matching native checkbox behavior.
	 */
	uncheckedValue?: string | undefined;
	/**
	 * The checkbox's value. Identifies it within a Checkbox Group, falling back to `name` when
	 * omitted. When submitting a form, a checked box submits `value`; with no `value`, it submits
	 * the native "on".
	 */
	value?: string | undefined;
}

/** The props of Checkbox.Indicator. */
export interface CheckboxIndicatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	CheckboxIndicatorState,
	HTMLSpanElement
> {
	/**
	 * Whether to keep the element in the DOM when the checkbox is not checked.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The button a browser clicks for a form's implicit submission (Enter in a field). */
export type DefaultFormSubmitter = HTMLButtonElement | HTMLInputElement;
