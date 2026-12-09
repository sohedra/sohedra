// CheckboxGroupParentStore's press cycle over time: all, none and the mixed value it returns to in
// its own order, disabled children kept as they are, a list that grows or shrinks, values set from
// outside, and the values an app's binding stores, ignores, filters or lands later.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	type CheckboxGroupChangeEventDetails,
	CheckboxGroupStore,
} from "../../../src/components/checkbox-group/index.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";

const ALL = ["a", "b", "c"];

/**
 * What the app's binding does with a value the group writes: keeps it, ignores it, lands it later
 * (`land()`), keeps it without `exclude`, or keeps a new array of the current selection once
 * (`same-once`), then keeps what it gets.
 */
type Store = "keep" | "ignore" | "defer" | { exclude: string } | "same-once";

/**
 * A group of `allValues` with a parent checkbox and a registered child per value. The app holds
 * the value (`app.value`) unless `uncontrolled`; `app.store` says what its binding does with a
 * write, `app.cancel` cancels every change, `app.disabled` lists the disabled children, and
 * `app.proposals` records each value proposed to `onValueChange`.
 */
function setup(
	initial: string[] = [],
	options: {
		allValues?: string[];
		store?: Store;
		uncontrolled?: boolean;
		disabled?: string[];
	} = {},
) {
	const store: Store = options.store ?? "keep";
	const app = $state({
		value: initial,
		allValues: options.allValues ?? ALL,
		disabled: options.disabled ?? ([] as string[]),
		cancel: false,
		store,
		deferred: [] as string[][],
		proposals: [] as string[][],
	});
	const group = new CheckboxGroupStore<PlatformTypes>(
		() => ({
			defaultValue: options.uncontrolled ? initial : undefined,
			onValueChange: (next: string[], details: CheckboxGroupChangeEventDetails<PlatformTypes>) => {
				app.proposals.push(next);
				if (app.cancel) {
					details.cancel();
				}
			},
			allValues: app.allValues,
			disabled: undefined,
		}),
		{
			value: options.uncontrolled
				? bound(
						() => undefined,
						() => {},
					)
				: bound(
						() => app.value,
						(next) => {
							const value = next ?? [];
							const store = app.store;
							if (store === "keep") {
								app.value = value;
							} else if (store === "same-once") {
								app.value = [...app.value];
								app.store = "keep";
							} else if (store === "defer") {
								app.deferred.push(value);
							} else if (store !== "ignore") {
								app.value = value.filter((v) => v !== store.exclude);
							}
						},
					),
			field: NULL_FIELD,
			fieldset: NULL_FIELDSET,
			labelable: NULL_LABELABLE,
		},
	);
	root(() => {
		group.connect();
		for (const value of ALL) {
			group.parent.registerChild({
				value: () => value,
				disabled: () => app.disabled.includes(value),
				renderedId: () => undefined,
			});
		}
	});
	flushSync();
	const press = () => {
		group.parent.toggleParent(changeDetails(), false);
		flushSync();
		return group.value;
	};
	const toggleChild = (value: string) => {
		group.parent.toggleChild(value, !group.value.includes(value), changeDetails());
		flushSync();
	};
	const land = () => {
		app.value = app.deferred.shift() ?? app.value;
		flushSync();
		return group.value;
	};
	const setFromOutside = (value: string[]) => {
		app.value = value;
		flushSync();
	};
	return { app, group, press, toggleChild, land, setFromOutside };
}

describe("CheckboxGroupParentStore", () => {
	describe("the cycle", () => {
		it("returns to the mixed value in its original order", () => {
			const { press } = setup(["c", "a"]);
			expect(press()).toEqual(ALL);
			expect(press()).toEqual([]);
			expect(press()).toEqual(["c", "a"]);
		});

		it("cycles an uncontrolled group through all, none and the mixed value", () => {
			const { press } = setup(["a"], { uncontrolled: true });
			expect(press()).toEqual(ALL);
			expect(press()).toEqual([]);
			expect(press()).toEqual(["a"]);
		});

		it("checks every child after a child is checked and unchecked following a full cycle", () => {
			const { group, press, toggleChild } = setup(["a"]);
			press();
			expect(press()).toEqual([]);
			toggleChild("b");
			toggleChild("b");
			expect(group.value).toEqual([]);
			expect(press()).toEqual(ALL);
		});

		it("returns to the mixed value after a child change is canceled", () => {
			const { app, group, press, toggleChild } = setup(["a"]);
			press();
			expect(press()).toEqual([]);
			app.cancel = true;
			toggleChild("b");
			expect(group.value).toEqual([]);
			app.cancel = false;
			expect(press()).toEqual(["a"]);
		});

		it("checks every remaining child after unchecking all and the list shrinks", () => {
			const { app, press } = setup(ALL);
			expect(press()).toEqual([]);
			app.allValues = ["a", "b"];
			expect(press()).toEqual(["a", "b"]);
		});

		it("checks every child after unchecking all and the list grows", () => {
			const { app, press } = setup(["a", "b"], { allValues: ["a", "b"] });
			expect(press()).toEqual([]);
			app.allValues = ALL;
			expect(press()).toEqual(ALL);
		});
	});

	describe("a disabled child", () => {
		it("leaves a checked disabled child checked, which is as unchecked as the group gets", () => {
			const { press } = setup(["a"], { disabled: ["a"] });
			expect(press()).toEqual(ALL);
			expect(press()).toEqual(["a"]);
			expect(press()).toEqual(ALL);
		});

		it("keeps a child checked that was disabled after checking all", () => {
			const { app, press } = setup([]);
			expect(press()).toEqual(ALL);
			app.disabled = ["a"];
			expect(press()).toEqual(["a"]);
		});

		it("keeps a child unchecked that was disabled after unchecking all", () => {
			const { app, press } = setup(["a"]);
			press();
			expect(press()).toEqual([]);
			app.disabled = ["a"];
			expect(press()).toEqual(["b", "c"]);
		});

		it("returns to the mixed value around a child disabled since", () => {
			const { app, press } = setup(["a"]);
			expect(press()).toEqual(ALL);
			app.disabled = ["b"];
			expect(press()).toEqual(["b"]);
			expect(press()).toEqual(["a", "b"]);
		});

		it("checks every child once a child is enabled after checking all from an empty group", () => {
			const { app, press } = setup([], { disabled: ["c"] });
			expect(press()).toEqual(["a", "b"]);
			app.disabled = [];
			expect(press()).toEqual(ALL);
		});

		it("unchecks every child once a disabled checked child is enabled after checking all", () => {
			const { app, press } = setup(["c"], { uncontrolled: true, disabled: ["c"] });
			expect(press()).toEqual(ALL);
			app.disabled = [];
			expect(press()).toEqual([]);
			expect(press()).toEqual(["c"]);
		});
	});

	describe("a value set from outside", () => {
		it.each([
			{ name: "with nothing pressed", pressed: [], outside: ["a"] },
			{ name: "after a child was pressed", pressed: ["a"], outside: ["b"] },
			{ name: "after the parent checked all", pressed: ["a", "parent"], outside: ["b"] },
			{
				name: "after the parent unchecked all",
				pressed: ["a", "parent", "parent"],
				outside: ["b"],
			},
		])("returns to a mixed value set $name", ({ pressed, outside }) => {
			const { press, toggleChild, setFromOutside } = setup([]);
			for (const id of pressed) {
				if (id === "parent") {
					press();
				} else {
					toggleChild(id);
				}
			}
			setFromOutside(outside);
			expect(press()).toEqual(ALL);
			expect(press()).toEqual([]);
			expect(press()).toEqual(outside);
		});

		it("unchecks every child after all of them were checked from outside", () => {
			const { toggleChild, press, setFromOutside } = setup([]);
			toggleChild("a");
			setFromOutside(ALL);
			expect(press()).toEqual([]);
		});

		it("keeps the cycle when the same values are set from outside in another order", () => {
			const { toggleChild, press, setFromOutside } = setup([]);
			toggleChild("a");
			expect(press()).toEqual(ALL);
			setFromOutside(["c", "b", "a"]);
			expect(press()).toEqual([]);
			expect(press()).toEqual(["a"]);
		});

		it("returns to the second of two mixed values set from outside", () => {
			const { toggleChild, press, setFromOutside } = setup([]);
			toggleChild("a");
			press();
			setFromOutside(["b"]);
			expect(press()).toEqual(ALL);
			setFromOutside(["c"]);
			expect(press()).toEqual(ALL);
			expect(press()).toEqual([]);
			expect(press()).toEqual(["c"]);
		});

		it("keeps a disabled child checked from outside while toggling the others", () => {
			const { press, setFromOutside } = setup([], { disabled: ["b", "c"] });
			setFromOutside(["c"]);
			expect(press()).toEqual(["a", "c"]);
			expect(press()).toEqual(["c"]);
			expect(press()).toEqual(["a", "c"]);
		});

		it("checks every child once a child is enabled after checking all around a disabled checked one", () => {
			const { app, press, setFromOutside } = setup([], { disabled: ["a", "c"] });
			setFromOutside(["a"]);
			expect(press()).toEqual(["a", "b"]);
			app.disabled = ["a"];
			expect(press()).toEqual(ALL);
		});

		it("doesn't return to a mixed value that was cleared from outside", () => {
			const { toggleChild, press, setFromOutside } = setup([]);
			toggleChild("a");
			setFromOutside([]);
			expect(press()).toEqual(ALL);
			expect(press()).toEqual([]);
			expect(press()).toEqual(ALL);
		});

		it("takes a value set from outside after a canceled change as a new mixed value", () => {
			const { app, toggleChild, press, setFromOutside } = setup([]);
			toggleChild("a");
			expect(press()).toEqual(ALL);
			app.cancel = true;
			expect(press()).toEqual(ALL);
			app.cancel = false;
			setFromOutside(["b"]);
			expect(press()).toEqual(ALL);
			expect(press()).toEqual([]);
			expect(press()).toEqual(["b"]);
		});
	});

	describe("the value the app stores", () => {
		it("takes a value set from outside after an ignored change as a new mixed value", () => {
			const { app, press, setFromOutside } = setup([], { store: "ignore" });
			expect(press()).toEqual([]);
			app.store = "keep";
			setFromOutside(["b"]);
			expect(press()).toEqual(ALL);
			expect(press()).toEqual([]);
			expect(press()).toEqual(["b"]);
		});

		it("keeps the cycle when the app filters the value it stores", () => {
			const { press } = setup(["a"], { store: { exclude: "c" } });
			expect(press()).toEqual(["a", "b"]);
			expect(press()).toEqual([]);
			expect(press()).toEqual(["a"]);
		});

		it.each([
			{ name: "an empty", value: [], requested: ALL },
			{ name: "a full", value: ALL, requested: [] },
			{ name: "a mixed", value: ["a"], requested: ALL },
		])(
			"proposes the same change again when $name group's app keeps the selection in a new array",
			({ value, requested }) => {
				const { app, press } = setup(value, { store: "same-once" });

				expect(press()).toEqual(value);
				expect(app.proposals).toEqual([requested]);

				expect(press()).toEqual(requested);
				expect(app.proposals).toEqual([requested, requested]);
			},
		);

		it("keeps a child change that lands after the parent was pressed", () => {
			const { toggleChild, press, land } = setup([], { store: "defer" });
			toggleChild("a");
			expect(press()).toEqual([]);
			land();
			expect(land()).toEqual(ALL);
			press();
			expect(land()).toEqual([]);
			press();
			expect(land()).toEqual(["a"]);
		});

		it("returns to a mixed value set from outside while changes land later", () => {
			const { press, land, setFromOutside } = setup([], { store: "defer" });
			press();
			expect(land()).toEqual(ALL);
			setFromOutside(["b"]);
			for (const expected of [ALL, [], ["b"]]) {
				press();
				expect(land()).toEqual(expected);
			}
		});
	});
});
