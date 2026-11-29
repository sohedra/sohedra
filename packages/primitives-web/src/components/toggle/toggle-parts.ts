import type {
	ToggleChangeEventDetails,
	ToggleChangeEventReason,
	ToggleComponent as ToggleComponentType,
	ToggleProps,
	ToggleState,
} from "./toggle-types.js";
import ToggleComponent from "./toggle.svelte";

/** A two-state button that can be on or off. Renders a `<button>` element. */
export const Toggle: ToggleComponentType = ToggleComponent;
export declare namespace Toggle {
	export type State = ToggleState;
	export type Props<TValue extends string = string> = ToggleProps<TValue>;
	export type ChangeEventReason = ToggleChangeEventReason;
	export type ChangeEventDetails = ToggleChangeEventDetails;
}
