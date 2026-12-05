// Slider's stores, rules and types, as the platforms import them.
export {
	SliderDragStore,
	type SliderDragStoreDeps,
	type SliderDragView,
	type SliderPointerPosition,
	type SliderPress,
	type SliderPressInput,
	type SliderPressPosition,
} from "./slider-drag-store.svelte.js";
export {
	areValuesEqual,
	getKeyboardValue,
	getPushedThumbValues,
	getSliderValue,
	isCompositeKey,
	isSliderKey,
	type MeasuredThumb,
	type MeasuredTrack,
	pickPressedThumb,
	resolveThumbCollision,
	type SliderProposal,
	type SliderKeyInput,
	type ThumbCollisionInput,
	toSliderValues,
	trackFraction,
	type TrackAxis,
	validateMinimumDistance,
	valueFromFraction,
} from "./slider-rules.js";
export { SliderStore, type SliderStoreDeps, type SliderStoreProps } from "./slider-store.svelte.js";
export {
	SliderThumbStore,
	type SliderThumbStoreDeps,
	type SliderThumbStoreProps,
} from "./slider-thumb-store.svelte.js";
export type {
	SliderControlState,
	SliderIndicatorState,
	SliderLabelState,
	SliderRootChangeEventCustomProperties,
	SliderRootChangeEventDetails,
	SliderRootChangeEventReason,
	SliderRootCommitEventDetails,
	SliderRootCommitEventReason,
	SliderRootState,
	SliderThumbAlignment,
	SliderThumbCollisionBehavior,
	SliderThumbMetadata,
	SliderThumbState,
	SliderTrackState,
	SliderValue,
	SliderValueState,
} from "./slider-types.js";
