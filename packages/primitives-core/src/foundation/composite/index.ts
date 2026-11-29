// Composite: a roving tab stop, where one item of a group holds the tab stop and the arrow keys move it.
export {
	RovingFocus,
	type RovingFocusDeps,
	type RovingFocusProps,
	type RovingItemsView,
} from "./composite-roving-focus.svelte.js";
export {
	type CaretPosition,
	getRovingStep,
	isCompositeKey,
	type ModifierKey,
	type RovingKeySource,
	ROVING_KEYS,
	type RovingOrientation,
	type RovingStepOptions,
} from "./composite-rules.js";
