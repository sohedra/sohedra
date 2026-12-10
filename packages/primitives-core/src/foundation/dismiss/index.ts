// Dismiss: closing a popup with Escape or a press outside it, and the decisions behind it.
export {
	type DismissChangeDetails,
	DismissInteraction,
	type DismissInteractionProps,
	type EscapeOutcome,
	type OutsidePress,
} from "./dismiss-interaction.svelte.js";
export {
	type DismissBubbles,
	focusStaysInPopupTree,
	landedInPopup,
	landedInPopupTree,
	normalizeBubbles,
	type OutsidePressEvent,
	type PressType,
} from "./dismiss-rules.js";
export type { DismissPopupView } from "./dismiss-types.js";
