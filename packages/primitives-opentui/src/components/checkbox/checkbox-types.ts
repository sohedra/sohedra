import type {
	CheckboxIndicatorState,
	CheckboxRootChangeEventDetails as PlatformCheckboxRootChangeEventDetails,
	CheckboxRootChangeEventReason,
	CheckboxRootState,
} from "@sohedra/primitives-core/checkbox";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { OpenTUITypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { CheckboxIndicatorState, CheckboxRootChangeEventReason, CheckboxRootState };

/** The details of a checked change: why and how it happened, and `cancel()` to refuse it. */
export type CheckboxRootChangeEventDetails = PlatformCheckboxRootChangeEventDetails<OpenTUITypes>;

/**
 * The props of Checkbox.Root. A terminal submits nothing by itself, so what feeds a native submit is left out:
 * `form`, `uncheckedValue` and `inputRef`. A Form gets whether the checkbox is ticked.
 */
export interface CheckboxRootProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	CheckboxRootState
> {
	/** Identifies the field when a form is submitted. */
	name?: string | undefined;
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
	 * Event handler called when the checkbox is ticked or unticked. `cancel()` keeps the old state.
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
	/**
	 * Whether the checkbox controls a group of child checkboxes.
	 *
	 * Must be used in a Checkbox Group.
	 * @default false
	 */
	parent?: boolean | undefined;
	/**
	 * Identifies the checkbox within a Checkbox Group, falling back to `name` when omitted.
	 */
	value?: string | undefined;
}

/** The props of Checkbox.Indicator. */
export interface CheckboxIndicatorProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	CheckboxIndicatorState
> {
	/**
	 * Whether to keep the element mounted when the checkbox is not checked.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}
