// Focus: a popup's focus on the web: the focus manager, the open method, opening on a trigger's focus, the focus guards and the markers the popup wiring finds elements by.
export { FOCUS_GUARD_ATTRIBUTE, focusGuardProps } from "./focus-guard.js";
export { useFocusManager } from "./focus-manager.svelte.js";
export {
	CLICK_TRIGGER_IDENTIFIER,
	FOCUS_GUARD_TYPE_ATTRIBUTE,
	FOCUSABLE_POPUP_PROPS,
	PORTAL_ATTRIBUTE,
	ROOT_OWNER_ATTRIBUTE,
	rootOwnerIdOf,
} from "./focus-markers.js";
export { useFocusOpen } from "./focus-open.svelte.js";
export { useOpenMethod } from "./focus-open-method.js";
export { getPopupFocusElement } from "./focus-tabbability.js";
export { useTriggerFocusGuards } from "./focus-trigger-guards.js";
export type { FocusPortalView, FocusTarget, PortalFocusManagerView } from "./focus-types.js";
