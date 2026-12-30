import type {
	CheckboxGroupChangeEventDetails,
	CheckboxGroupChangeEventReason,
	CheckboxGroupProps,
	CheckboxGroupState,
} from "./checkbox-group-types.js";
import CheckboxGroupComponent from "./checkbox-group.svelte";

/** Provides a shared state to a series of checkboxes. Renders a `<view>` element. */
export const CheckboxGroup = CheckboxGroupComponent;
export declare namespace CheckboxGroup {
	export type Props = CheckboxGroupProps;
	export type State = CheckboxGroupState;
	export type ChangeEventReason = CheckboxGroupChangeEventReason;
	export type ChangeEventDetails = CheckboxGroupChangeEventDetails;
}
