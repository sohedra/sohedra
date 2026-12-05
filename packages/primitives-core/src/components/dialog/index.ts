// Dialog's store, rules, handle and types, as the platforms import them. AlertDialog and Drawer build on them.
export { createDialogHandle, DialogHandle } from "./dialog-handle.js";
export {
	dialogCloseTakesActiveTrigger,
	DIALOG_NAMES,
	dialogModal,
	type DialogOutsidePress,
	dialogOutsidePress,
	dialogPointerDismissalDisabled,
	type DialogPressContext,
	dismissesOnOutsidePress,
} from "./dialog-rules.js";
export {
	type DialogNestedView,
	type DialogParentView,
	DialogStore,
	type DialogStoreDeps,
	type DialogStoreProps,
} from "./dialog-store.svelte.js";
export type {
	DialogBackdropState,
	DialogCloseState,
	DialogDescriptionState,
	DialogPopupState,
	DialogPortalState,
	DialogRootChangeEventDetails,
	DialogRootChangeEventReason,
	DialogRootState,
	DialogTitleState,
	DialogTriggerState,
	DialogVariant,
	DialogViewportState,
} from "./dialog-types.js";
