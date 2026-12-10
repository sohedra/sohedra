import { DrawerBackdropCssVariables, DrawerPopupCssVariables } from "./drawer-attributes.js";

// The swipe variables change every frame and nothing below the popup reads them: registered
// without inheritance, they don't restyle the popup's subtree on each frame. Once per document
// realm, as the registration is.
let swipeVariablesRegistered = false;

/** Registers Drawer.Popup's swipe variables as non-inherited custom properties, once. */
export function registerSwipeVariables(): void {
	if (swipeVariablesRegistered || typeof CSS === "undefined" || !("registerProperty" in CSS)) {
		swipeVariablesRegistered = true;
		return;
	}
	swipeVariablesRegistered = true;
	const register = (name: string, syntax: string, initialValue: string) => {
		try {
			CSS.registerProperty({ name, syntax, inherits: false, initialValue });
		} catch {
			// Already registered.
		}
	};
	register(DrawerPopupCssVariables.swipeMovementX, "<length>", "0px");
	register(DrawerPopupCssVariables.swipeMovementY, "<length>", "0px");
	register(DrawerPopupCssVariables.snapPointOffset, "<length>", "0px");
	register(DrawerBackdropCssVariables.swipeProgress, "<number>", "0");
	register(DrawerPopupCssVariables.swipeStrength, "<number>", "1");
}
