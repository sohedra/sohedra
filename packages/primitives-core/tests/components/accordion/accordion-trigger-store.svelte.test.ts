// AccordionTriggerStore: disabled with its item or on its own, its state, and a press refused while
// disabled.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { AccordionItemStore } from "../../../src/components/accordion/accordion-item-store.svelte.js";
import { AccordionStore } from "../../../src/components/accordion/accordion-store.svelte.js";
import { AccordionTriggerStore } from "../../../src/components/accordion/accordion-trigger-store.svelte.js";
import type { AccordionValue } from "../../../src/components/accordion/accordion-types.js";
import { bound, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

const press = () => changeDetails(REASONS.triggerPress);

function setup(initial: { item?: boolean; trigger?: boolean | null } = {}) {
	const platform = createFakePlatform({ order: { compare: () => 0 } });
	const props = $state({ item: initial.item, trigger: initial.trigger });
	let value = $state.raw<AccordionValue<unknown> | undefined>(undefined);
	const root = new AccordionStore<FakeTypes>(
		() => ({
			defaultValue: undefined,
			onValueChange: undefined,
			disabled: undefined,
			multiple: undefined,
			orientation: undefined,
			hiddenUntilFound: undefined,
			keepMounted: undefined,
		}),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			order: platform.order,
			scheduler: platform.scheduler,
		},
	);
	effectRoot(() => root.connect());
	const item = new AccordionItemStore<FakeTypes>(
		() => ({ value: "a", disabled: props.item, onOpenChange: undefined }),
		{ root, ids: { value: "generated", trigger: "trigger", panel: "panel" } },
	);
	effectRoot(() => item.connect());
	const trigger = new AccordionTriggerStore<FakeTypes>(() => ({ disabled: props.trigger }), {
		item,
	});
	flushSync();
	return { props, item, trigger };
}

describe("AccordionTriggerStore", () => {
	it("is disabled with its item, even when its own `disabled` is false", () => {
		const { props, trigger } = setup({ item: true, trigger: false });
		expect(trigger.disabled).toBe(true);
		expect(trigger.state.disabled).toBe(true);
		props.item = false;
		expect(trigger.disabled).toBe(false);
	});

	it("is disabled on its own while its item isn't", () => {
		const { props, trigger, item } = setup({ trigger: true });
		expect(trigger.disabled).toBe(true);
		expect(trigger.state.disabled).toBe(true);
		expect(item.state.disabled).toBe(false);
		props.trigger = null;
		expect(trigger.disabled).toBe(false);
	});

	it("opens its item on a press, and refuses one while disabled", () => {
		const { props, trigger, item } = setup();
		expect(trigger.toggle(press())).toBe(true);
		expect(item.open).toBe(true);
		props.trigger = true;
		expect(trigger.toggle(press())).toBe(false);
		expect(item.open).toBe(true);
	});
});
