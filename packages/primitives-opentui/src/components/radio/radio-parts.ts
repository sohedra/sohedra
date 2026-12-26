import RadioIndicator from "./radio-indicator.svelte";
import RadioRoot from "./radio-root.svelte";
import type {
	RadioIndicatorProps,
	RadioIndicatorState,
	RadioRootComponent,
	RadioRootProps,
	RadioRootState,
} from "./radio-types.js";

/** Represents the radio button itself. Renders a `<box>` element and a hidden `<box>` beside it. */
export const Root: RadioRootComponent = RadioRoot;
export declare namespace Root {
	export type Props<TValue = unknown> = RadioRootProps<TValue>;
	export type State = RadioRootState;
}

/** Indicates whether the radio button is selected. Renders a `<box>` element. */
export const Indicator = RadioIndicator;
export declare namespace Indicator {
	export type Props = RadioIndicatorProps;
	export type State = RadioIndicatorState;
}
