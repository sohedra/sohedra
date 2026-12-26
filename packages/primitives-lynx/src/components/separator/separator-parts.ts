import type { SeparatorProps, SeparatorState } from "./separator-types.js";
import SeparatorComponent from "./separator.svelte";

/** A line or a gap that separates content. Renders a `<view>` element. */
export const Separator = SeparatorComponent;
export declare namespace Separator {
	export type Props = SeparatorProps;
	export type State = SeparatorState;
}
