import type { ButtonProps, ButtonState } from "./button-types.js";
import ButtonComponent from "./button.svelte";

/** A button component that can be used to trigger actions. Renders a `<button>` element. */
export const Button = ButtonComponent;
export declare namespace Button {
	export type Props = ButtonProps;
	export type State = ButtonState;
}
