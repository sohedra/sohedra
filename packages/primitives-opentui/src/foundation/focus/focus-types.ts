import type { InteractionType } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

/** Where focus goes when a popup opens or closes. */
export type FocusTarget =
	| boolean
	| OpenTUIElement
	| null
	| ((interactionType: InteractionType) => boolean | OpenTUIElement | null | void)
	| undefined;

/** The Popup part's focus props, from its options function. */
export interface FocusManagerOptions {
	/** Where focus goes as the popup opens. */
	readonly initialFocus: FocusTarget;
	/** Where focus goes as it closes. */
	readonly finalFocus: FocusTarget;
}
