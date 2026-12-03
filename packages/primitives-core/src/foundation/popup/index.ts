// Popup: what every popup shares: its store and open pipeline, the behaviour rows, trigger registration, the Portal's and a trigger's state, the handle base, the popup tree and the open-change details.
export { POPUP_BEHAVIOR, type PopupBehavior, type PopupStoreKind } from "./popup-behavior.js";
export { EventEmitter } from "./popup-event-emitter.js";
export { type ClosePartCount, closePartCount, useClosePart } from "./popup-close-parts.svelte.js";
export { type PopupNode, PopupTree } from "./popup-tree.js";
export {
	type AttachableHandle,
	connectHandle,
	detachedPopupDeps,
	HANDLE_ATTACH,
	HANDLE_STORE,
	PopupHandle,
} from "./popup-handle.svelte.js";
export {
	hoverOpenInstantType,
	isClickLikeEventType,
	isNestedInPopup,
	movesToOtherTrigger,
	pressOpenState,
} from "./popup-rules.js";
export { PopupStore } from "./popup-store.svelte.js";
export {
	PopupPortalStore,
	type PopupPortalStoreDeps,
	type PopupPortalStoreProps,
} from "./popup-portal-store.svelte.js";
export { useTriggerRegistration } from "./popup-trigger-registration.svelte.js";
export { PopupTriggerStore, type PopupTriggerStoreProps } from "./popup-trigger-store.svelte.js";
export type {
	InstantType,
	InteractionType,
	OpenChangeDetails,
	OpenChangeSource,
	PopupHooks,
	PopupPortalState,
	PopupRequest,
	PopupRequestDetails,
	PopupStoreDeps,
	PopupStoreProps,
	PopupTriggerData,
	PopupTriggerState,
} from "./popup-types.js";
export type { PopupView } from "./popup-view.js";
