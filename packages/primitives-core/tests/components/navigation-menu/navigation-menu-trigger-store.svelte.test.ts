// NavigationMenuTriggerStore on the fake platform: its state, the keys that open its item, when its
// interactions act, and the pointer block its opening hands to the popup's hover.
import { flushSync, untrack } from "svelte";
import { describe, expect, it } from "vitest";

import {
	NavigationMenuStore,
	NavigationMenuTriggerStore,
} from "../../../src/components/navigation-menu/index.js";
import { bound, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { element } from "../../kit/kit-stand-ins.js";

function menu(
	props: { value: unknown; orientation: "horizontal" },
	parent: NavigationMenuStore | null,
) {
	return new NavigationMenuStore(
		() => ({
			defaultValue: undefined,
			onValueChange: undefined,
			onOpenChangeComplete: undefined,
			delay: undefined,
			closeDelay: undefined,
			orientation: props.orientation,
		}),
		{
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			defaultPopupId: "menu",
			tree: null,
			platform: createFakePlatform(),
			parent,
			nodeId: "node",
			parentNodeId: null,
		},
	);
}

function setup(nested = false) {
	const props = $state({ value: undefined as unknown, orientation: "horizontal" as const });
	const outer = { value: undefined, orientation: "horizontal" as const };
	const store = menu(props, nested ? menu(outer, null) : null);
	const triggerProps = $state({ itemValue: "a" as unknown, disabled: false });
	const triggerElement = element("trigger");
	const trigger = new NavigationMenuTriggerStore(
		() => ({ ...triggerProps, element: triggerElement }),
		{ root: store, scheduler: createFakePlatform().scheduler },
	);
	root(() => {
		store.connect();
		trigger.connect();
		$effect(() => {
			void trigger.element;
			return untrack(() => store.addTrigger("id-a", trigger));
		});
	});
	flushSync();
	return { store, trigger, triggerProps, triggerElement };
}

describe("NavigationMenuTriggerStore", () => {
	it("reports its item's open state and its own disabled state", () => {
		const { store, trigger, triggerProps } = setup();
		expect(trigger.state).toEqual({ open: false, disabled: false });
		store.setValue("a", changeDetails(REASONS.triggerPress));
		flushSync();
		expect(trigger.state).toEqual({ open: true, disabled: false });
		triggerProps.disabled = true;
		flushSync();
		expect(trigger.state.disabled).toBe(true);
		expect(trigger.interactionsEnabled).toBe(false);
	});

	it("opens on the orientation's open key, only at the top level", () => {
		expect(setup().trigger.opensOnKey("ArrowDown", false)).toBe(true);
		expect(setup().trigger.opensOnKey("ArrowRight", false)).toBe(false);
		expect(setup(true).trigger.opensOnKey("ArrowDown", false)).toBe(false);
	});

	it("turns down a close of another item", () => {
		const { store, trigger } = setup();
		store.setValue("b", changeDetails(REASONS.triggerPress));
		flushSync();
		expect(trigger.requestOpenChange(false, changeDetails(REASONS.triggerPress))).toBe(false);
		expect(store.value).toBe("b");
	});

	it("hands its pointer block to the popup's hover when it opens, except for a finger", () => {
		const { store, trigger, triggerElement } = setup();
		trigger.setPointerType("touch");
		store.popup.setOpen(true, changeDetails(REASONS.triggerPress, "click", triggerElement), {
			eventType: "click",
		});
		flushSync();
		expect(store.popup.hover!.blockPointerEvents).toBe(false);
		store.setValue(null, changeDetails(REASONS.triggerPress));
		flushSync();
		trigger.setPointerType("mouse");
		store.popup.setOpen(true, changeDetails(REASONS.triggerPress, "click", triggerElement), {
			eventType: "click",
		});
		flushSync();
		expect(store.popup.hover!.blockPointerEvents).toBe(true);
	});
});
