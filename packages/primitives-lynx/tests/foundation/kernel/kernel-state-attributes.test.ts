// getStateClasses: state as classes, Lynx's styling hooks, by the default rule and a mapping's.
import { describe, expect, it } from "vitest";

import { getStateClasses } from "../../../src/foundation/kernel/kernel-state-attributes.js";

describe("getStateClasses", () => {
	it("names what is true, and joins a value to its name", () => {
		const state = { readOnly: true, disabled: false, side: "bottom", valid: null, index: 0 };
		expect(getStateClasses(state)).toBe("ui-readonly ui-side-bottom");
		expect(getStateClasses({})).toBe("");
	});

	it("lets a mapping name a key's class, or leave it out", () => {
		const state = { open: false, size: 4, active: true };
		const classes = getStateClasses(state, {
			open: (open) => (open ? "ui-open" : "ui-closed"),
			size: () => null,
		});
		expect(classes).toBe("ui-closed ui-active");
	});
});
