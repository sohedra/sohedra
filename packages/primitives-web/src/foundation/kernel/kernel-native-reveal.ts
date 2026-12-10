// The style that hides a browser's own reveal button in a password input, for an input with a
// toggle of its own.
import type { PlacedStyle } from "./kernel-placed-style.js";

/** The class that hides a password input's own reveal button. */
export const HIDE_NATIVE_REVEAL_CLASS_NAME = "sohedra-hide-native-reveal";

/** The marker on the one style element per document or shadow root. */
const HIDE_NATIVE_REVEAL_ATTRIBUTE = "data-sohedra-hide-native-reveal";

/** The style that hides the reveal button Edge draws in a password input (`::-ms-reveal`). */
export const HIDE_NATIVE_REVEAL_STYLE: PlacedStyle = {
	attribute: HIDE_NATIVE_REVEAL_ATTRIBUTE,
	css: `.${HIDE_NATIVE_REVEAL_CLASS_NAME}::-ms-reveal{display:none}`,
};
