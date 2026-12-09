// AccordionItemStore: open while the accordion holds its value, its onOpenChange before the
// accordion's, its generated value and disabled state, the trigger id the panel names.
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
		itemProps: {
			disabled?: boolean;
			onOpenChange?: (open: boolean, details: { cancel(): void }) => void;
		} = {},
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

describe("AccordionItemStore", () => {
	it("is open while the accordion's value holds its value", () => {
		const { root, item } = setup({ defaultValue: ["a"] });
		const a = item("a");
		const b = item("b");
		expect(a.open).toBe(true);
		expect(a.collapsible.open).toBe(true);
		expect(b.open).toBe(false);
		expect(b.collapsible.toggle(press())).toBe(true);
		flushSync();
		expect(root.value).toEqual(["b"]);
		expect(a.collapsible.open).toBe(false);
		expect(b.collapsible.open).toBe(true);
	});

	it("calls its onOpenChange before the accordion's, and a cancel stops both", () => {
		const calls: string[] = [];
		const { root, props, item } = setup({ onValueChange: () => calls.push("root") });
		const a = item("a", {
			onOpenChange: () => {
				calls.push("item");
			},
		});
		a.collapsible.toggle(press());
		expect(calls).toEqual(["item", "root"]);

		props.onValueChange = (_value, details) => details.cancel();
		expect(a.collapsible.toggle(press())).toBe(false);
		expect(root.value).toEqual(["a"]);
	});

	it("doesn't ask the accordion when its own onOpenChange cancels", () => {
		const onValueChange = vi.fn();
		const { root, item } = setup({ onValueChange });
		const a = item("a", {
			onOpenChange: (_open: boolean, details: { cancel(): void }) => details.cancel(),
		});
		expect(a.collapsible.toggle(press())).toBe(false);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(root.value).toEqual([]);
	});

	it("uses the generated value without one, and is disabled with its root", () => {
		const { root, props, item } = setup({ multiple: true });
		const a = item(undefined);
		a.collapsible.toggle(press());
		expect(root.value).toEqual(["generated"]);
		expect(a.disabled).toBe(false);
		props.disabled = true;
		expect(a.disabled).toBe(true);
		expect(a.state).toMatchObject({ disabled: true, open: true, hidden: false, index: 0 });
	});

	it("names the registered trigger, the generated one after its release, none after unmount", () => {
		const { item } = setup();
		const a = item("a");
		expect(a.triggerId).toBe("trigger");
		const release = a.registerTrigger("custom");
		expect(a.triggerId).toBe("custom");
		release();
		expect(a.triggerId).toBe(undefined);
		a.registerTrigger(undefined);
		expect(a.triggerId).toBe("trigger");
	});

	it("names no trigger while its trigger renders no id, the generated one after it renders that", () => {
		const { item } = setup();
		const a = item("a");
		const release = a.registerTrigger(null);
		expect(a.triggerId).toBe(undefined);
		release();
		expect(a.triggerId).toBe(undefined);
		a.registerTrigger(undefined);
		expect(a.triggerId).toBe("trigger");
	});
});
