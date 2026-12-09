// CheckboxGroupParentStore: a parent checkbox's checked and mixed states, its press cycle through
// all, none and the user's own selection (which a value set from outside the group's checkboxes
// starts again), a cancelled press, the children's disabled states, and the ids it controls.

import { describe, expect, it } from "vitest";

import {
	type CheckboxGroupChangeEventDetails,
	CheckboxGroupParentStore,
	CheckboxGroupStore,
} from "../../../src/components/checkbox-group/index.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import type { PlatformTypes } from "../../../src/foundation/kernel/index.js";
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
			fieldset: NULL_FIELDSET,
			labelable: NULL_LABELABLE,
		},
	);
	root(() => group.connect());
	return { group, state };
}

/** A child checkbox's view, as a child registers it. */
function child(value: string, { disabled = false, id }: { disabled?: boolean; id?: string }) {
	return { value: () => value, disabled: () => disabled, renderedId: () => id };
}

describe("CheckboxGroupParentStore", () => {
	describe("a value set from outside", () => {
		it("starts the cycle again from that value: all, none, then that value", () => {
			const { group, state } = setup();
			state.value = ["a"];

			group.parent.toggleParent(changeDetails(), false);
			expect(state.value).toEqual(["a", "b", "c"]);
			group.parent.toggleParent(changeDetails(), false);
			expect(state.value).toEqual([]);
			group.parent.toggleParent(changeDetails(), false);
			expect(state.value).toEqual(["a"]);
		});
	});

	describe("a parent over a group view", () => {
		/** A parent over a plain view of a group, whose setValue writes unless `cancel` is set. */
		function parentOver(value: string[] = [], options: { cancel?: boolean } = {}) {
			const group = $state({ value });
			const parent = new CheckboxGroupParentStore<PlatformTypes>({
				group: {
					allValues: ["a", "b"],
					get value() {
						return group.value;
					},
					setValue: (next, d: CheckboxGroupChangeEventDetails<PlatformTypes>) => {
						if (options.cancel) {
							d.cancel();
							return false;
						}
						group.value = next;
						return true;
					},
				},
			});
			return { parent, group };
		}

		it("is checked while every child is, and mixed while some are", () => {
			const { parent, group } = parentOver();
			expect(parent.checked).toBe(false);
			expect(parent.indeterminate).toBe(false);
			group.value = ["a"];
			expect(parent.indeterminate).toBe(true);
			expect(parent.isChildChecked("a")).toBe(true);
			expect(parent.isChildChecked("b")).toBe(false);
			group.value = ["a", "b"];
			expect(parent.checked).toBe(true);
			expect(parent.indeterminate).toBe(false);
		});

		it("adds and removes a child's value on the child's press", () => {
			const { parent, group } = parentOver(["a"]);
			parent.toggleChild("b", true, changeDetails());
			expect(group.value).toEqual(["a", "b"]);
			parent.toggleChild("a", false, changeDetails());
			expect(group.value).toEqual(["b"]);
		});

		it("proposes the same step again after a press the group cancelled", () => {
			const { parent, group } = parentOver([], { cancel: true });
			parent.toggleParent(changeDetails(), false);
			parent.toggleParent(changeDetails(), false);
			expect(group.value).toEqual([]);
		});

		it("forgets a child's disabled state once the child lets go of it", () => {
			const { parent, group } = parentOver();
			const release = parent.registerChild(child("a", { disabled: true }));
			parent.toggleParent(changeDetails(), false);
			expect(group.value).toEqual(["b"]);

			release();
			group.value = [];
			parent.toggleParent(changeDetails(), false);
			expect(group.value).toEqual(["a", "b"]);
		});

		it("names its children's ids in the order of allValues, and drops a released one", () => {
			const { parent } = parentOver();
			const releaseB = parent.registerChild(child("b", { id: "id-b" }));
			const releaseA = parent.registerChild(child("a", { id: "id-a" }));
			const releaseA2 = parent.registerChild(child("a", { id: "id-a2" }));
			expect(parent.ariaControls).toBe("id-a id-a2 id-b");

			releaseA();
			expect(parent.ariaControls).toBe("id-a2 id-b");
			releaseA2();
			releaseB();
			expect(parent.ariaControls).toBe(undefined);
		});
	});
});
