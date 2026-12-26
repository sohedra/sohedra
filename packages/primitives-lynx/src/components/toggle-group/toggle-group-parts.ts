import type {
	ToggleGroupChangeEventDetails,
	ToggleGroupChangeEventReason,
	ToggleGroupComponent as ToggleGroupComponentType,
	ToggleGroupProps,
	ToggleGroupState,
} from "./toggle-group-types.js";
import ToggleGroupComponent from "./toggle-group.svelte";

/** Provides a shared state to a series of toggle buttons. Renders a `<view>` element. */
export const ToggleGroup: ToggleGroupComponentType = ToggleGroupComponent;
export declare namespace ToggleGroup {
	export type State = ToggleGroupState;
	export type Props<TValue extends string = string> = ToggleGroupProps<TValue>;
	export type ChangeEventReason = ToggleGroupChangeEventReason;
	export type ChangeEventDetails = ToggleGroupChangeEventDetails;
}
