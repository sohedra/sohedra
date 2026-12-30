import type {
	RadioGroupChangeEventDetails,
	RadioGroupChangeEventReason,
	RadioGroupComponent as RadioGroupComponentType,
	RadioGroupProps,
	RadioGroupState,
} from "./radio-group-types.js";
import RadioGroupComponent from "./radio-group.svelte";

/** Provides shared state to a series of radio buttons. Renders a `<view>` element. */
export const RadioGroup: RadioGroupComponentType = RadioGroupComponent;
export declare namespace RadioGroup {
	export type Props<TValue = unknown> = RadioGroupProps<TValue>;
	export type State = RadioGroupState;
	export type ChangeEventReason = RadioGroupChangeEventReason;
	export type ChangeEventDetails = RadioGroupChangeEventDetails;
}
