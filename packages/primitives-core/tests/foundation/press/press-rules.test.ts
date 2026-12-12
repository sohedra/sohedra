// pressesOnKey: Enter presses a button on its down and Space on its up, as a native button does; a
// composite item takes Space on its down; a native element presses itself; a key with no release
// presses at once.
import { describe, expect, it } from "vitest";

import {
	pressesOnKey,
	type KeyPhase,
	type PressKey,
	type PressTarget,
} from "../../../src/foundation/press/index.js";

const PLAIN: PressTarget = { native: false, composite: false };
const NATIVE: PressTarget = { native: true, composite: false };
const COMPOSITE: PressTarget = { native: false, composite: true };
const NATIVE_COMPOSITE: PressTarget = { native: true, composite: true };

/** The phases in which `key` presses `target`. */
function phases(key: PressKey, target: PressTarget): KeyPhase[] {
	return (["down", "up", "whole"] as const).filter((phase) => pressesOnKey(key, phase, target));
}

describe("pressesOnKey", () => {
	it("presses a non-native button with Enter on its down and Space on its up", () => {
		expect(phases("enter", PLAIN)).toEqual(["down", "whole"]);
		expect(phases("space", PLAIN)).toEqual(["up", "whole"]);
	});

	it("leaves a native button's keys to the element", () => {
		expect(phases("enter", NATIVE)).toEqual([]);
		expect(phases("space", NATIVE)).toEqual([]);
	});

	it.each([
		{ name: "non-native", target: COMPOSITE },
		{ name: "native", target: NATIVE_COMPOSITE },
	])("presses a $name composite item with Space on its down, never on its up", ({ target }) => {
		expect(phases("space", target)).toEqual(["down", "whole"]);
	});

	it("presses a composite item with Enter as it would outside the widget", () => {
		expect(phases("enter", COMPOSITE)).toEqual(phases("enter", PLAIN));
		expect(phases("enter", NATIVE_COMPOSITE)).toEqual(phases("enter", NATIVE));
	});
});
