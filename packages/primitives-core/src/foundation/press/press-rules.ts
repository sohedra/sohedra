import type { KeyPhase, PressKey, PressTarget } from "./press-types.js";

/**
 * Whether `key` presses `target` in `phase`, as a native button does: Enter on its down, Space on
 * its up, so leaving before the release cancels it. A composite item takes Space on its down; a
 * native element presses itself otherwise. A key with no release (`whole`) presses where either
 * phase would.
 */
export function pressesOnKey(key: PressKey, phase: KeyPhase, target: PressTarget): boolean {
	if (target.composite && key === "space") {
		return phase !== "up";
	}
	if (target.native) {
		return false;
	}
	return phase === "whole" || phase === (key === "enter" ? "down" : "up");
}
