// Composite: a roving tab stop, where one item of a group holds the tab stop and the arrow keys move it.
export type {
	CompositeItemFacts,
	RovingFocusDeps,
	RovingFocusEvents,
	RovingFocusProps,
	CaretPosition,
	ModifierKey,
	RovingKeyFacts,
	RovingOrientation,
	RovingStepOptions,
} from "./composite-types.js";
export { RovingFocus } from "./composite-roving-focus.svelte.js";
export { getRovingStep, ROVING_KEYS } from "./composite-rules.js";
