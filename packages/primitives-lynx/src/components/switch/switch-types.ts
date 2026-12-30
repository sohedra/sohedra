import type {
	SwitchRootChangeEventDetails as PlatformSwitchRootChangeEventDetails,
	SwitchRootChangeEventReason,
	SwitchRootState,
	SwitchThumbState,
} from "@sohedra/primitives-core/switch";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { LynxTypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { SwitchRootChangeEventReason, SwitchRootState, SwitchThumbState };

/** The details of a checked change: why and how it happened, and `cancel()` to refuse it. */
export type SwitchRootChangeEventDetails = PlatformSwitchRootChangeEventDetails<LynxTypes>;

/**
 * The props of Switch.Root. Lynx submits nothing by itself, so what feeds a native submit is left
 * out: `form`, `value`, `uncheckedValue` and `inputRef`. A Form gets whether the switch is on.
 */
export interface SwitchRootProps extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	SwitchRootState
> {
	/**
	 * Whether the switch is currently active (`bind:checked`).
	 *
	 * To render an uncontrolled switch, use the `defaultChecked` prop instead.
	 */
	checked?: boolean | undefined;
	/**
	 * Whether the switch is initially active.
	 *
	 * To render a controlled switch, use the `checked` prop instead.
	 * @default false
	 */
	defaultChecked?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/** Event handler called when the switch is activated or deactivated. `cancel()` keeps the old state. */
	onCheckedChange?:
		| ((checked: boolean, eventDetails: SwitchRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the user should be unable to activate or deactivate the switch.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Whether the user must activate the switch before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/** Identifies the field when a form is submitted, unless `<Field.Root>` has a `name`. */
	name?: string | null | undefined;
}

/** The props of Switch.Thumb. */
export type SwitchThumbProps = SohedraComponentProps<LynxElements["view"], SwitchThumbState>;
