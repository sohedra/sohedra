import FieldsetLegend from "./fieldset-legend.svelte";
import FieldsetRoot from "./fieldset-root.svelte";
import type {
	FieldsetLegendProps,
	FieldsetLegendState,
	FieldsetRootProps,
	FieldsetRootState,
} from "./fieldset-types.js";

/** Groups a shared legend with related controls. Renders a `<view>` element. */
export const Root = FieldsetRoot;
export declare namespace Root {
	export type Props = FieldsetRootProps;
	export type State = FieldsetRootState;
}

/** A heading for the fieldset. Renders a `<view>` element. */
export const Legend = FieldsetLegend;
export declare namespace Legend {
	export type Props = FieldsetLegendProps;
	export type State = FieldsetLegendState;
}
