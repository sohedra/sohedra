// Radio's rules as facts in and an outcome out: the indicator's state from its radio's and its
// transition.
import { describe, expect, it } from "vitest";

import { radioIndicatorState, type RadioRootState } from "../../../src/components/radio/index.js";
import { NULL_FIELD } from "../../../src/foundation/form/index.js";

const ROOT: RadioRootState = {
	...NULL_FIELD.state,
	checked: false,
	disabled: true,
	readOnly: false,
	required: true,
};

describe("radioIndicatorState", () => {
	it("is the radio's state with where the indicator's transition is", () => {
		expect(radioIndicatorState(ROOT, "starting")).toEqual({
			...ROOT,
			transitionStatus: "starting",
		});
		expect(radioIndicatorState(ROOT, undefined).transitionStatus).toBeUndefined();
	});
});
