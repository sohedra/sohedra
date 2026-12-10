// Popover's store, rules, handle and types, as the platforms import them.
export { createPopoverHandle, PopoverHandle } from "./popover-handle.js";
export {
	isTouchPressOpen,
	OPEN_DELAY,
	PATIENT_CLICK_THRESHOLD,
	popoverOutsidePress,
	triggerHasFocusGuards,
} from "./popover-rules.js";
export {
	PopoverStore,
	type PopoverStoreDeps,
	type PopoverStoreProps,
	type PopoverTriggerData,
} from "./popover-store.svelte.js";
export type {
	PopoverArrowState,
	PopoverBackdropState,
	PopoverCloseState,
	PopoverDescriptionState,
	PopoverPopupState,
	PopoverPortalState,
	PopoverPositionerState,
	PopoverRootChangeEventDetails,
	PopoverRootChangeEventReason,
	PopoverRootState,
	PopoverTitleState,
	PopoverTriggerState,
	PopoverViewportState,
} from "./popover-types.js";
