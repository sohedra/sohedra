import type { SeparatorProps, SeparatorState } from "./separator-types.js";
import SeparatorComponent from "./separator.svelte";

/** A separator element accessible to screen readers. Renders a `<div>` element. */
export const Separator = SeparatorComponent;
export declare namespace Separator {
	export type Props = SeparatorProps;
	export type State = SeparatorState;
}
