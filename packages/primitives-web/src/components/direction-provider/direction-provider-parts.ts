import type { DirectionProviderProps, DirectionProviderState } from "./direction-provider-types.js";
import DirectionProviderComponent from "./direction-provider.svelte";

/** Enables RTL behavior for Sohedra components. Doesn't render its own HTML element. */
export const DirectionProvider = DirectionProviderComponent;
export declare namespace DirectionProvider {
	export type Props = DirectionProviderProps;
	export type State = DirectionProviderState;
}
