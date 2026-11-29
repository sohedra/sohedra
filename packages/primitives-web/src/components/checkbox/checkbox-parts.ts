import CheckboxIndicator from "./checkbox-indicator.svelte";
import CheckboxRoot from "./checkbox-root.svelte";
import type {
	CheckboxIndicatorProps,
	CheckboxIndicatorState,
	CheckboxRootChangeEventDetails,
	CheckboxRootChangeEventReason,
	CheckboxRootProps,
	CheckboxRootState,
} from "./checkbox-types.js";

/** Represents the checkbox itself. Renders a `<span>` element and a hidden `<input>` beside it. */
export const Root = CheckboxRoot;
export declare namespace Root {
	export type Props = CheckboxRootProps;
	export type State = CheckboxRootState;
	export type ChangeEventReason = CheckboxRootChangeEventReason;
	export type ChangeEventDetails = CheckboxRootChangeEventDetails;
}

/** Indicates whether the checkbox is ticked. Renders a `<span>` element. */
export const Indicator = CheckboxIndicator;
export declare namespace Indicator {
	export type Props = CheckboxIndicatorProps;
	export type State = CheckboxIndicatorState;
}
