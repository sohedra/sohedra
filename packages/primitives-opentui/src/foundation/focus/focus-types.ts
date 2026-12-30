import type { FocusPopupView } from "@sohedra/primitives-core/foundation/focus";
import type { InteractionType } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes } from "../kernel/index.js";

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
	/** Whether focus goes there although it has moved on: by default for anything but a boolean. */
	readonly explicitFinalFocus?: boolean | undefined;
}

/** What a trigger's opening on focus reads, from its options function. */
export interface FocusOpenOptions {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: FocusPopupView<OpenTUITypes>;
	/** The trigger element. */
	readonly triggerElement: OpenTUIElement | null;
	/** Whether focus on the trigger opens the popup. */
	readonly enabled: boolean;
	/** Waits this long after focus before opening, in ms. */
	readonly delay?: number | undefined;
}
