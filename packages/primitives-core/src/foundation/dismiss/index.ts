// Dismiss: closing a popup with Escape or a press outside it, and the decisions behind it.
export { Dismissal } from "./dismiss-dismissal.svelte.js";
export { normalizeBubbles } from "./dismiss-rules.js";
export type {
	DismissPopupView,
	DismissChangeDetails,
	DismissalProps,
	EscapeOutcome,
	OutsidePress,
	DismissBubbles,
	OutsidePressEvent,
	PressType,
} from "./dismiss-types.js";
export { claimLayer, nextLayer } from "./dismiss-layers.js";
