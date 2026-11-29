// Checkbox's rules as facts in and an outcome out: the indicator's state from its checkbox's and
// its transition.
import { describe, expect, it } from "vitest";

import {
	checkboxIndicatorState,
	type CheckboxRootState,
} from "../../../src/components/checkbox/index.js";
import { NULL_FIELD } from "../../../src/foundation/form/index.js";

const ROOT: CheckboxRootState = {
	...NULL_FIELD.state,
	checked: true,
	disabled: false,
	readOnly: true,
	required: false,
	indeterminate: true,
};

describe("checkboxIndicatorState", () => {
	it("is the checkbox's state with where the indicator's transition is", () => {
		expect(checkboxIndicatorState(ROOT, "ending")).toEqual({ ...ROOT, transitionStatus: "ending" });
		expect(checkboxIndicatorState(ROOT, undefined).transitionStatus).toBeUndefined();
	});
});
