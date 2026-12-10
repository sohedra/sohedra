// NumberField's stores, rules and types, as the platforms import them.
export { type KeyTarget, type ScrubDirection, wrapCursorCoordinate } from "./number-field-rules.js";
export {
	NumberFieldScrubAreaStore,
	type NumberFieldScrubAreaStoreDeps,
	type NumberFieldScrubAreaStoreProps,
} from "./number-field-scrub-area-store.svelte.js";
export {
	NumberFieldStepperStore,
	type NumberFieldStepperStoreDeps,
	type NumberFieldStepperStoreProps,
	type StepperClickSource,
	type StepperInput,
} from "./number-field-stepper-store.svelte.js";
export {
	type IncrementParams,
	NumberFieldStore,
	type NumberFieldStoreDeps,
	type NumberFieldStoreProps,
} from "./number-field-store.svelte.js";
export {
	NumberFieldTextEntry,
	type NumberFieldTextEntryDeps,
	type NumberFieldTextEntryView,
	type NumberFieldWheelSource,
} from "./number-field-text-entry.js";
export type {
	NumberFieldChangeEventCustomProperties,
	NumberFieldDecrementState,
	NumberFieldDirection,
	NumberFieldDirectionalChangeReason,
	NumberFieldGroupState,
	NumberFieldIncrementState,
	NumberFieldInputState,
	NumberFieldRootChangeEventDetails,
	NumberFieldRootChangeEventReason,
	NumberFieldRootCommitEventDetails,
	NumberFieldRootCommitEventReason,
	NumberFieldRootState,
	NumberFieldScrubAreaCursorState,
	NumberFieldScrubAreaState,
	NumberFieldStep,
	StepModifiers,
} from "./number-field-types.js";
