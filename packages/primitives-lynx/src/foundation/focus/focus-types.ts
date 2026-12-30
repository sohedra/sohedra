import type { InteractionType } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxElement } from "@sohedra/svelte-lynx";

/** Where focus goes when a popup opens or closes. */
export type FocusTarget =
	| boolean
	| LynxElement
	| null
	| ((interactionType: InteractionType) => boolean | LynxElement | null | void)
	| undefined;

/** The Popup part's focus props, from its options function. */
export interface FocusManagerOptions {
	/** Where focus goes as the popup opens. */
	readonly initialFocus: FocusTarget;
	/** Where focus goes as it closes. */
	readonly finalFocus: FocusTarget;
	/** Whether focus goes there although it has moved on: by default for anything but a boolean. */
	readonly explicitFinalFocus?: boolean | undefined;
	/**
	 * Whether focus goes to the first control in the popup on a desktop, not to the popup, whose keys lead
	 * through a list. @default false
	 */
	readonly startsAtControl?: boolean | undefined;
}
