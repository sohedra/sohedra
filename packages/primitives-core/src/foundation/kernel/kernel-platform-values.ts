// Facts the platform measures or classifies and passes into core calls as plain values.

import type { PointerType } from "./kernel-types.js";

/** Mouse or pen (some Linux Chromium mice report `pen`); loosely, also an unknown type. */
export function isMouseLikePointerType(
	pointerType: PointerType | undefined,
	strict?: boolean,
): boolean {
	const values: (PointerType | undefined)[] = ["mouse", "pen"];
	if (!strict) {
		values.push("", undefined);
	}
	return values.includes(pointerType);
}
