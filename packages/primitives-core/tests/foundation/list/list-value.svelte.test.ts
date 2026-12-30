// ListValue: a list's value as Select builds it, a press and its cancel, how the value is
// submitted, autofill, what happens when the items change, a form reset, and what its field is
// told. The items register through a stand-in collection the test fills.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import type { SelectRootChangeEventDetails } from "../../../src/components/select/index.js";
import type { OrderedItems } from "../../../src/foundation/collection/index.js";
import { NULL_FIELD } from "../../../src/foundation/form/index.js";
import {
	bound,
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import {
	type ListValueItemFacts,
	ListValue,
	type ListValueProps,
	type ListValueView,
} from "../../../src/foundation/list/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { event } from "../../kit/kit-stand-ins.js";

type Details = SelectRootChangeEventDetails<PlatformTypes>;
/** The Root's props as `$state`, with the `value` binding. */
type Props = ListValueProps<Details> & { value: unknown };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };
type View = {
	-readonly [K in keyof ListValueView<PlatformTypes>]: ListValueView<PlatformTypes>[K];
};

const DEFAULTS: MutableProps = {
	value: undefined,
	defaultValue: undefined,
	onValueChange: undefined,
	name: undefined,
	multiple: undefined,
	itemToStringLabel: undefined,
	itemToStringValue: undefined,
	isItemEqualToValue: undefined,
};

const press = () => changeDetails(REASONS.itemPress);
const autofilled = event("change");

/**
 * The store as Select builds it, connected, over a list whose items hold `itemValues`: the test
 * changes `registry.values` as items register, and `list.disabled`.
 */
function setup(
	initial: Partial<MutableProps> = {},
	itemValues: unknown[] = ["a", "b", "c"],
	anyValueSelects?: boolean,
) {
	const props = $state<MutableProps>({ ...DEFAULTS, ...initial });
	const registry = $state({ values: itemValues });
	// Boundary: the store reads only the collection's size and entries, which the stand-in has.
	const collection = {
		get size() {
			return registry.values.length;
		},
		get entries() {
			return registry.values.map((value, index) => ({
				index,
				registration: { metadata: { value } },
			}));
		},
	} as unknown as OrderedItems<PlatformTypes, ListValueItemFacts>;
	const list = $state<View>({ disabled: false, collection });
	const { scheduler } = createFakePlatform();
	const store = new ListValue<PlatformTypes, Details>(() => props, {
		name: "Select",
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		list,
		field: NULL_FIELD,
		scheduler,
		noneDetails: (event) => createChangeEventDetails(REASONS.none, event),
		anyValueSelects,
	});
	const disconnect = root(() => store.connect());
	flushSync();
	return { props, registry, list, store, scheduler, disconnect };
}

const cancelAll = (_value: unknown, details: Details) => details.cancel();

describe("ListValue", () => {
	it("defaults to null, or a stable empty list in multiple mode", () => {
		expect(setup().store.current).toBe(null);
		const { store } = setup({ multiple: true });
		expect(store.current).toEqual([]);
		expect(store.current).toBe(setup({ multiple: true }).store.current);
		expect(store.hasSelectedValue).toBe(false);
	});

	it("keeps the list of values while re-registered items hold the same ones", () => {
		const { registry, store } = setup();
		const values = store.values;
		registry.values = ["a", "b", "c"];
		flushSync();
		expect(store.values).toBe(values);
	});

	describe("a press", () => {
		it("toggles pressed values in multiple mode with the comparer", () => {
			const comparer = (a: { id: number }, b: { id: number }) => a.id === b.id;
			const { store } = setup(
				{
					multiple: true,
					defaultValue: [{ id: 1 }],
					isItemEqualToValue: comparer as Props["isItemEqualToValue"],
				},
				[{ id: 1 }, { id: 2 }],
			);
			expect(store.isSelected({ id: 1 })).toBe(true);
			expect(store.pressedValue({ id: 1 })).toEqual([]);
			expect(store.pressedValue({ id: 2 })).toEqual([{ id: 1 }, { id: 2 }]);
		});

		it("asks for the pressed item's value in single mode", () => {
			const { store } = setup({ defaultValue: "a" });
			expect(store.pressedValue("b")).toBe("b");
			expect(store.isSelected("a")).toBe(true);
			expect(store.isSelected("b")).toBe(false);
		});

		it("starts a list from a multiple value that isn't one", () => {
			const { store, props } = setup({ multiple: true });
			props.value = "a";
			expect(store.pressedValue("b")).toEqual(["b"]);
			expect(store.isSelected("a")).toBe(false);
		});

		it("lets onValueChange cancel a change", () => {
			const onValueChange = vi.fn((_value: unknown, eventDetails: { cancel(): void }) =>
				eventDetails.cancel(),
			);
			const { store } = setup({ onValueChange: onValueChange as Props["onValueChange"] });
			expect(store.setValue("b", press())).toBe(false);
			expect(store.current).toBe(null);
			expect(onValueChange).toHaveBeenCalledTimes(1);
		});

		it("counts an accepted press as a user change, and a change from the input as none", () => {
			const { store } = setup();
			expect(store.setValue("b", press())).toBe(true);
			expect(store.userChanges.count).toBe(1);
			expect(store.inputValue("c", changeDetails(REASONS.none, "change"))).toBe(true);
			expect(store.current).toBe("c");
			expect(store.userChanges.count).toBe(1);
		});
	});

	describe("for forms", () => {
		it("serializes single and multiple values for forms", () => {
			const single = setup({
				defaultValue: { id: 7 },
				itemToStringValue: (v) => `#${(v as { id: number }).id}`,
			});
			expect(single.store.serializedValue).toBe("#7");
			expect(single.store.formValue).toBe("#7");

			const multiple = setup({ multiple: true, defaultValue: ["a", "c"] });
			expect(multiple.store.serializedValue).toBe("");
			expect(multiple.store.serializedValues).toEqual(["a", "c"]);
			expect(multiple.store.formValue).toEqual(["a", "c"]);
		});

		it("serializes the default a native reset restores, not the current value", () => {
			const { store, props } = setup({
				defaultValue: { id: 7 },
				itemToStringValue: (v) => `#${(v as { id: number }).id}`,
			});
			props.value = { id: 8 };
			expect(store.serializedValue).toBe("#8");
			expect(store.serializedDefaultValue).toBe("#7");

			expect(setup().store.serializedDefaultValue).toBe("");
			expect(setup({ multiple: true, defaultValue: ["a"] }).store.serializedDefaultValue).toBe("");
		});

		it("holds no value that serializes to an empty string, and holds a non-empty list", () => {
			expect(setup({ defaultValue: "" }).store.hasSelectedValue).toBe(false);
			expect(setup({ defaultValue: "a" }).store.hasSelectedValue).toBe(true);
			expect(setup({ multiple: true, defaultValue: ["a"] }).store.hasSelectedValue).toBe(true);
		});

		it("holds an empty string when any value selects", () => {
			expect(setup({ defaultValue: "" }, undefined, true).store.hasSelectedValue).toBe(true);
			expect(setup({ defaultValue: null }, undefined, true).store.hasSelectedValue).toBe(false);
		});

		it("submits no list for a multiple value that isn't one", () => {
			const { store, props } = setup({ multiple: true });
			props.value = "a";
			expect(store.serializedValues).toEqual([]);
			expect(store.formValue).toBe("a");
		});

		it("tells its field its value, name, filled state and how two values compare", () => {
			const { store, list } = setup({ name: "fruit", defaultValue: "a" });
			expect(store.link.value).toBe("a");
			expect(store.link.name).toBe("fruit");
			expect(store.link.filled).toBe(true);
			expect(store.link.disabled).toBe(false);
			list.disabled = true;
			expect(store.link.disabled).toBe(true);
			expect(store.link.getFormValue?.()).toBe("a");
			expect(store.link.sameValue?.(["a"], ["a"])).toBe(true);
			expect(store.link.sameValue?.(["a"], ["b"])).toBe(false);
		});
	});

	describe("autofill", () => {
		it("autofills by serialized value, then label, then rendered label, ignoring case", () => {
			const { store } = setup({}, [
				{ value: "us", label: "United States" },
				{ value: "fr", label: "France" },
				"plain",
			]);
			expect(store.autofill("FR", () => null, autofilled)).toBe(true);
			expect(store.current).toEqual({ value: "fr", label: "France" });
			expect(store.autofill("united states", () => null, autofilled)).toBe(true);
			expect(store.current).toEqual({ value: "us", label: "United States" });
			expect(store.autofill("Shown", (index) => (index === 2 ? "shown" : null), autofilled)).toBe(
				true,
			);
			expect(store.current).toBe("plain");
			expect(store.autofill("nowhere", () => null, autofilled)).toBe(false);
			expect(store.current).toBe("plain");
		});

		it("ignores autofill in multiple mode", () => {
			const { store } = setup({ multiple: true });
			expect(store.autofill("a", () => null, autofilled)).toBe(false);
			expect(store.current).toEqual([]);
		});

		it("proposes the autofilled value through onValueChange as no user change", () => {
			const onValueChange = vi.fn();
			const { store } = setup({ onValueChange });
			expect(store.autofill("b", () => null, autofilled)).toBe(true);
			expect(onValueChange).toHaveBeenCalledWith(
				"b",
				expect.objectContaining({ reason: REASONS.none, event: autofilled }),
			);
			expect(store.userChanges.count).toBe(0);
		});
	});

	describe("when the items change", () => {
		it("falls back to the initial value, else null, when the selected item leaves", () => {
			const { registry, store } = setup({ defaultValue: "b" });
			store.setValue("c", press());
			registry.values = ["a", "b"];
			flushSync();
			store.itemsChanged("b", autofilled);
			expect(store.current).toBe("b");

			registry.values = ["a"];
			flushSync();
			store.itemsChanged("b", autofilled);
			expect(store.current).toBe(null);
		});

		it("drops the multiple values no item holds", () => {
			const onValueChange = vi.fn();
			const { registry, store } = setup({
				multiple: true,
				defaultValue: ["a", "c"],
				onValueChange,
			});
			registry.values = ["a", "b"];
			flushSync();
			store.itemsChanged(["a", "c"], autofilled);
			expect(store.current).toEqual(["a"]);
			expect(onValueChange).toHaveBeenCalledTimes(1);

			// With no items left, nothing holds the value (whether to reconcile an empty list is
			// itemsRendered's decision).
			registry.values = [];
			flushSync();
			store.itemsChanged(["a", "c"], autofilled);
			expect(store.current).toEqual([]);
		});

		it("leaves a value the items still hold alone", () => {
			const onValueChange = vi.fn();
			const { store } = setup({ multiple: true, defaultValue: ["a"], onValueChange });
			store.itemsChanged(["a"], autofilled);
			const single = setup({ defaultValue: "a", onValueChange });
			single.store.itemsChanged("a", autofilled);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		// A value no item holds (`"x"`) is proposed again on each reconcile; `onValueChange`
		// records the event's type, and cancels.
		describe("itemsRendered", () => {
			function rendered() {
				const reconcile = vi.fn();
				const select = setup(
					{
						defaultValue: "x",
						onValueChange: (_value, details) => {
							reconcile((details.event as Event).type);
							details.cancel();
						},
					},
					[],
				);
				const render = (count: number, type = "event") => {
					select.registry.values = Array.from({ length: count }, (_, index) => `item-${index}`);
					flushSync();
					return select.store.itemsRendered(count, event(type));
				};
				return { ...select, reconcile, render };
			}

			it("skips a list that never rendered an item and the first render", () => {
				const { scheduler, reconcile, render } = rendered();
				expect(render(0)).toBe(false);
				expect(render(3)).toBe(false);
				scheduler.runMicrotasks();
				expect(reconcile).not.toHaveBeenCalled();
				expect(render(2)).toBe(true);
				expect(reconcile).toHaveBeenCalledTimes(1);
			});

			it("reconciles a list emptied after it rendered, once it is still empty", () => {
				const { scheduler, reconcile, render } = rendered();
				render(3);
				expect(render(0, "emptied")).toBe(false);
				expect(reconcile).not.toHaveBeenCalled();
				scheduler.runMicrotasks();
				expect(reconcile).toHaveBeenCalledWith("emptied");

				// The next items are a first render again.
				expect(render(3)).toBe(false);
				expect(reconcile).toHaveBeenCalledTimes(1);
			});

			it("treats a list emptied and refilled within one update as replaced, not emptied", () => {
				const { scheduler, reconcile, render } = rendered();
				render(3);
				render(0);
				expect(render(3, "refilled")).toBe(true);
				scheduler.runMicrotasks();
				expect(reconcile).toHaveBeenCalledTimes(1);
				expect(reconcile).toHaveBeenCalledWith("refilled");
			});

			it("keeps the value when the items go with their popup, and takes the next for the first", () => {
				const { scheduler, reconcile, render, store } = rendered();
				render(3);
				render(0);
				store.itemsLeft();
				scheduler.runMicrotasks();
				render(0);
				scheduler.runMicrotasks();
				expect(render(3)).toBe(false);
				expect(reconcile).not.toHaveBeenCalled();
			});

			it("drops a pending empty check when disposed", () => {
				const { scheduler, reconcile, disconnect, render } = rendered();
				render(3);
				render(0);
				disconnect();
				scheduler.runMicrotasks();
				expect(reconcile).not.toHaveBeenCalled();
				expect(scheduler.pending.microtasks).toBe(0);
			});
		});
	});

	it("resets to the default value without onValueChange", () => {
		const onValueChange = vi.fn();
		const { store } = setup({ defaultValue: "a", onValueChange });
		store.setValue("b", press());
		onValueChange.mockClear();
		store.reset();
		expect(store.current).toBe("a");
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("lets onValueChange cancel a change the input reports", () => {
		const { store } = setup({ onValueChange: cancelAll });
		expect(store.inputValue("b", press())).toBe(false);
		expect(store.current).toBe(null);
	});
});
