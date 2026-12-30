import type {
	CheckboxGroupChangeEventDetails as PlatformCheckboxGroupChangeEventDetails,
	CheckboxGroupChangeEventReason,
	CheckboxGroupState,
} from "@sohedra/primitives-core/checkbox-group";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { SohedraComponentProps, OpenTUITypes } from "../../foundation/kernel/index.js";

export type { CheckboxGroupChangeEventReason, CheckboxGroupState };

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type CheckboxGroupChangeEventDetails = PlatformCheckboxGroupChangeEventDetails<OpenTUITypes>;

/** The props of CheckboxGroup. */
export interface CheckboxGroupProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	CheckboxGroupState
> {
	/**
	 * Names of the checkboxes in the group that should be ticked (`bind:value`).
	 *
	 * To render an uncontrolled checkbox group, use the `defaultValue` prop instead.
	 */
	value?: string[] | undefined;
	/**
	 * Names of the checkboxes in the group that should be initially ticked.
	 *
	 * To render a controlled checkbox group, use the `value` prop instead.
	 */
	defaultValue?: string[] | undefined;
	/**
	 * Event handler called when a checkbox in the group is ticked or unticked.
	 * Provides the new value as an argument.
	 */
	onValueChange?:
		| ((value: string[], eventDetails: CheckboxGroupChangeEventDetails) => void)
		| undefined;
	/** Names of all checkboxes in the group. Use this when creating a parent checkbox. */
	allValues?: string[] | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}
