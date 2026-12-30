// Composite: a roving tab stop, where one item of a group holds the tab stop and the arrows move it.
export type {
	CompositeItemFacts,
	RovingFocusDeps,
	RovingFocusEvents,
	RovingFocusProps,
	CaretPosition,
	RovingMoveFacts,
	RovingStepOptions,
} from "./composite-types.js";
export { RovingFocus } from "./composite-roving-focus.svelte.js";
export { getRovingStep, getSkippedIndices, isRovingMove } from "./composite-rules.js";
