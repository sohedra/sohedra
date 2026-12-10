// AccordionStore: one open item or several, onValueChange and its cancel, the root's state.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { AccordionItemStore } from "../../../src/components/accordion/accordion-item-store.svelte.js";
import {
	AccordionStore,
	type AccordionStoreProps,
} from "../../../src/components/accordion/accordion-store.svelte.js";
import type { AccordionValue } from "../../../src/components/accordion/accordion-types.js";
import { REASONS, bound } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

type MutableProps = {
	-readonly [K in keyof AccordionStoreProps<FakeTypes, unknown>]: AccordionStoreProps<
		FakeTypes,
		unknown
	>[K];
} & { value: AccordionValue<unknown> | undefined };

const press = () => changeDetails(REASONS.triggerPress);

function setup(initial: Partial<MutableProps> = {}) {
	const platform = createFakePlatform({
		order: { compare: (a, b) => (a as unknown as number) - (b as unknown as number) },
	});
	let elements = 0;
	const { value: initialValue, ...rest } = initial;
	const props = $state<Omit<MutableProps, "value">>({
		defaultValue: undefined,
		onValueChange: undefined,
		disabled: undefined,
		multiple: undefined,
		orientation: undefined,
		hiddenUntilFound: undefined,
		keepMounted: undefined,
		...rest,
	});
	// The value is replaced, never mutated, as a binding to raw state holds it.
	let value = $state.raw(initialValue);
	const root = new AccordionStore<FakeTypes>(() => props, {
		value: bound(
			() => value,
			(next) => (value = next),
		),
		order: platform.order,
		scheduler: platform.scheduler,
	});
	effectRoot(() => root.connect());
	const item = (
		value: unknown,
		itemProps: { disabled?: boolean; onOpenChange?: () => void } = {},
	) => {
		const store = new AccordionItemStore<FakeTypes>(
			() => ({
				value,
				disabled: itemProps.disabled,
				onOpenChange: itemProps.onOpenChange,
			}),
			{ root, ids: { value: "generated", trigger: "trigger", panel: "panel" } },
		);
		effectRoot(() => store.connect());
		const element = elements++ as never;
		store.entry.register(element, () => ({
			hidden: false,
			disabled: false,
			nativelyDisabled: false,
			label: undefined,
		}));
		return store;
	};
	flushSync();
	return { props, root, item };
}

describe("AccordionStore", () => {
	it("opens one item at a time unless multiple", () => {
		const { root, props } = setup();
		expect(root.setItemOpen("a", true, press())).toBe(true);
		expect(root.value).toEqual(["a"]);
		root.setItemOpen("b", true, press());
		expect(root.value).toEqual(["b"]);
		root.setItemOpen("b", false, press());
		expect(root.value).toEqual([]);

		props.multiple = true;
		root.setItemOpen("a", true, press());
		root.setItemOpen("b", true, press());
		expect(root.value).toEqual(["a", "b"]);
		root.setItemOpen("a", false, press());
		expect(root.value).toEqual(["b"]);
	});

	it("calls onValueChange first, and a cancel keeps the value", () => {
		const onValueChange = vi.fn();
		const { root, props } = setup({ defaultValue: ["a"], onValueChange });
		root.setItemOpen("b", true, press());
		expect(onValueChange).toHaveBeenCalledWith(
			["b"],
			expect.objectContaining({ reason: "trigger-press" }),
		);
		props.onValueChange = (_value, details) => details.cancel();
		expect(root.setItemOpen("b", false, press())).toBe(false);
		expect(root.value).toEqual(["b"]);
	});

	it("states disabled and orientation, with the value as given", () => {
		const { root } = setup({ defaultValue: [1], disabled: true });
		expect(root.state).toEqual({ value: [1], disabled: true, orientation: "vertical" });
	});
});
