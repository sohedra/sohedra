// Dialog's store, rules, handle and types, as the platforms import them. AlertDialog and Drawer build on them.
export { createDialogHandle, DialogHandle } from "./dialog-handle.js";
export {
	DIALOG_NAMES,
	dialogModal,
	dialogOutsidePress,
	dialogPointerDismissalDisabled,
	dismissesOnOutsidePress,
} from "./dialog-rules.js";
export { DialogStore } from "./dialog-store.svelte.js";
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
	DialogOutsidePress,
	DialogPressContext,
	DialogNestedView,
	DialogParentView,
	DialogStoreDeps,
	DialogStoreProps,
} from "./dialog-types.js";
