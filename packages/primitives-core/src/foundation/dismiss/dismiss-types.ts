// What dismissal reads of a popup beyond every interaction's base: its bubbling answers and its
// own dismissal.

import type { PlatformTypes } from "../kernel/index.js";
import type { BubbleAnswers, PopupBaseView } from "../popup-base/index.js";
import type { DismissInteraction } from "./dismiss-interaction.svelte.js";

/** A popup as dismissal sees it. */
export interface DismissPopupView<
	T extends PlatformTypes = PlatformTypes,
> extends PopupBaseView<T> {
	/** Whether Escape and outside presses inside the popup also reach its ancestors. */
	readonly dismissBubbles: BubbleAnswers;
	/** The popup's dismissal: the decisions, and the press being followed. */
	readonly dismiss: DismissInteraction<T>;
}
