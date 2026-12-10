// CollapsibleTriggerStore: disabled by its own `disabled` or by its collapsible's, its state, and a
// press refused while disabled.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { CollapsibleStore } from "../../../src/components/collapsible/collapsible-store.svelte.js";
import { CollapsibleTriggerStore } from "../../../src/components/collapsible/collapsible-trigger-store.svelte.js";
import { bound, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

const press = () => changeDetails(REASONS.triggerPress);

function setup(initial: { root?: boolean; trigger?: boolean | null } = {}) {
	const platform = createFakePlatform();
	const props = $state({ root: initial.root, trigger: initial.trigger });
	let open = $state<boolean | undefined>(undefined);
	const collapsible = new CollapsibleStore(
		() => ({ defaultOpen: undefined, onOpenChange: undefined, disabled: props.root }),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			defaultPanelId: "panel",
			scheduler: platform.scheduler,
		},
	);
	effectRoot(() => collapsible.connect());
	const trigger = new CollapsibleTriggerStore(() => ({ disabled: props.trigger }), {
		collapsible,
	});
	flushSync();
	return { props, collapsible, trigger };
}

describe("CollapsibleTriggerStore", () => {
	it("takes its collapsible's disabled state while its own is unset", () => {
		const { props, trigger } = setup({ root: true });
		expect(trigger.disabled).toBe(true);
		expect(trigger.state.disabled).toBe(true);
		props.trigger = null;
		expect(trigger.disabled).toBe(true);
		props.root = false;
		expect(trigger.disabled).toBe(false);
	});

	it("stays disabled while its collapsible is, even with its own disabled set to false", () => {
		const { trigger, collapsible } = setup({ root: true, trigger: false });
		expect(trigger.disabled).toBe(true);
		expect(trigger.state.disabled).toBe(true);
		expect(collapsible.state.disabled).toBe(true);
	});

	it("is disabled by its own disabled while its collapsible isn't", () => {
		const { props, trigger, collapsible } = setup({ root: false, trigger: true });
		expect(trigger.disabled).toBe(true);
		expect(trigger.state.disabled).toBe(true);
		expect(collapsible.state.disabled).toBe(false);
		props.trigger = false;
		expect(trigger.disabled).toBe(false);
	});

	it("toggles the collapsible on a press, and refuses one while disabled", () => {
		const { props, trigger, collapsible } = setup();
		expect(trigger.toggle(press())).toBe(true);
		expect(collapsible.open).toBe(true);
		props.trigger = true;
		expect(trigger.toggle(press())).toBe(false);
		expect(collapsible.open).toBe(true);
	});
});
