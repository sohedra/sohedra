import type {
	InputChangeEventDetails,
	InputChangeEventReason,
	InputProps,
	InputState,
} from "./input-types.js";
import InputComponent from "./input.svelte";

/** A native input element that automatically works with Field. Renders an `<input>` element. */
export const Input = InputComponent;
export declare namespace Input {
	export type Props = InputProps;
	export type State = InputState;
	export type ChangeEventReason = InputChangeEventReason;
	export type ChangeEventDetails = InputChangeEventDetails;
}
