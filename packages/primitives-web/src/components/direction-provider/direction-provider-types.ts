import type { TextDirection } from "@sohedra/primitives-core/foundation/kernel";
import type { Snippet } from "svelte";

export type { DirectionValue } from "../../foundation/kernel/index.js";
export type { TextDirection };

/** The state of DirectionProvider, which renders no element. */
export interface DirectionProviderState {}

/** The props of DirectionProvider. */
export interface DirectionProviderProps {
	/** The content the direction applies to. */
	children?: Snippet | undefined;
	/**
	 * The reading direction of the text
	 * @default 'ltr'
	 */
	direction?: TextDirection | undefined;
}
