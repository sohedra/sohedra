// CheckboxGroupParentStore: a parent checkbox's press cycle through all, none and the user's own
// selection, which a value set from outside the group's checkboxes starts again.

import { describe, expect, it } from "vitest";

import { CheckboxGroupStore } from "../../../src/components/checkbox-group/index.js";
import { NULL_FIELD } from "../../../src/foundation/form/index.js";
import { bound } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";

/** A controlled group of "a", "b" and "c" with a parent checkbox, as CheckboxGroup builds it. */
function setup() {
	const state = $state({ value: [] as string[] });
	const group = new CheckboxGroupStore(
		() => ({
			defaultValue: undefined,
			onValueChange: undefined,
			allValues: ["a", "b", "c"],
			disabled: undefined,
		}),
		{
			value: bound(
				() => state.value,
				(next) => (state.value = next ?? []),
			),
			field: NULL_FIELD,
		},
	);
	root(() => group.connect());
	return { group, state };
}

describe("CheckboxGroupParentStore", () => {
	describe("a value set from outside", () => {
		it("starts the cycle again from that value: all, none, then that value", () => {
			const { group, state } = setup();
			state.value = ["a"];

			group.parent.toggleParent(changeDetails());
			expect(state.value).toEqual(["a", "b", "c"]);
			group.parent.toggleParent(changeDetails());
			expect(state.value).toEqual([]);
			group.parent.toggleParent(changeDetails());
			expect(state.value).toEqual(["a"]);
		});
	});
});
