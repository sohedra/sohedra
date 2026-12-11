// Facts the platform measures or classifies and passes into core calls as plain values.

import type { PointerType } from "./kernel-types.js";

/** Mouse or pen (some Linux Chromium mice report `pen`), or an unknown type. */
export function isMouseLikePointerType(pointerType: PointerType): boolean {
	return pointerType === "mouse" || pointerType === "pen" || pointerType === "";
}
