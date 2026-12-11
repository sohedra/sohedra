// NavigationMenuStore on the fake platform: the open value, the close cycle and focus return, the
// trigger an open change is routed to, patient clicks, item switches, nested link presses, and the
// positioner's instant window.
import { flushSync, untrack } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	NavigationMenuStore,
	NavigationMenuTriggerStore,
	NAVIGATION_MENU_PATIENT_CLICK_THRESHOLD as PATIENT_CLICK_THRESHOLD,
	PositionerInstant,
	type NavigationMenuStoreProps,
} from "../../../src/components/navigation-menu/index.js";
import {
	bound,
	type PlatformTypes,
	type PointerType,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakePlatform } from "../../kit/kit-fake-platform.js";
import { element } from "../../kit/kit-stand-ins.js";

// The props as a function, `value` as a binding, the deps object.
type Props = NavigationMenuStoreProps<unknown, PlatformTypes> & { value: unknown };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

function setup(
	initial: Partial<MutableProps> = {},
	options: { parent?: NavigationMenuStore | null; parentNodeId?: string } = {},
) {
	const platform = createFakePlatform();
	const props = $state<MutableProps>({
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		onOpenChangeComplete: undefined,
		delay: undefined,
		closeDelay: undefined,
		orientation: undefined,
		...initial,
	});
	const store = new NavigationMenuStore(() => props, {
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		defaultPopupId: "menu",
		tree: null,
		platform,
		parent: options.parent ?? null,
		nodeId: "node",
		parentNodeId: options.parentNodeId ?? null,
	});
	root(() => store.connect());
	flushSync();
	return { props, store, platform };
}

/** A trigger of the item `itemValue`, registered with the store, its element a stand-in. */
function addTrigger(
	store: NavigationMenuStore,
	platform: FakePlatform,
	itemValue: unknown,
	{ disabled = false }: { readonly disabled?: boolean } = {},
) {
	const triggerElement = element(`trigger-${String(itemValue)}`);
	// Plain: the tests never change a trigger's props, and the element is compared by identity,
	// which a deep `$state` proxy would change.
	const triggerProps = { itemValue, disabled, element: triggerElement };
	const trigger = new NavigationMenuTriggerStore(() => triggerProps, {
		root: store,
		scheduler: platform.scheduler,
	});
	root(() => {
		trigger.connect();
		$effect(() => {
			void trigger.element;
			return untrack(() => store.addTrigger(`id-${String(itemValue)}`, trigger));
		});
	});
	flushSync();
	return { trigger, element: triggerElement, props: triggerProps };
}

const press = (trigger?: object) => changeDetails(REASONS.triggerPress, "click", trigger);
const hover = (trigger?: object) => changeDetails(REASONS.triggerHover, "mouseenter", trigger);
const reason = (value: string) => changeDetails(value, "sohedra");

/** Ends a close: the exit animations are done. */
function finishClose(store: NavigationMenuStore, platform: FakePlatform) {
	platform.scheduler.runFrames();
	flushSync();
	store.popup.unmount();
	flushSync();
}

describe("NavigationMenuStore", () => {
	it("is open while its value is non-nullish, falsy values included", () => {
		const { store } = setup();
		expect(store.popup.open).toBe(false);
		for (const value of [0, "", false, "item"]) {
			store.setValue(value, press());
			flushSync();
			expect(store.popup.open).toBe(true);
			expect(store.value).toBe(value);
		}
		store.setValue(null, press());
		flushSync();
		expect(store.popup.open).toBe(false);
	});

	it("makes its Positioner inert while closed, and lets pointer input reach it", () => {
		const { store } = setup();
		expect(store.popup.positionerInert).toBe(true);
		expect(store.popup.positionerIgnoresPointer).toBe(false);
		store.setValue("a", press());
		flushSync();
		expect(store.popup.positionerInert).toBe(false);
		expect(store.popup.positionerIgnoresPointer).toBe(false);
	});

	it("calls onValueChange only when the value changes, and lets it cancel", () => {
		const onValueChange = vi.fn();
		const { store } = setup({ onValueChange });
		store.setValue("a", press());
		store.setValue("a", press());
		expect(onValueChange).toHaveBeenCalledTimes(1);
		onValueChange.mockImplementationOnce((_value, details) => details.cancel());
		store.setValue("b", press());
		flushSync();
		expect(store.value).toBe("a");
	});

	it("reports no trigger for a close that names no element", () => {
		const onValueChange = vi.fn();
		const { store, platform } = setup({ onValueChange });
		const a = addTrigger(store, platform, "a");
		store.setValue("a", press(a.element));
		flushSync();
		expect(store.popup.activeTriggerElement).toBe(a.element);
		store.setValue(null, reason(REASONS.escapeKey));
		expect(onValueChange).toHaveBeenLastCalledWith(
			null,
			expect.objectContaining({ reason: REASONS.escapeKey, trigger: undefined }),
		);
	});

	it("follows a controlled value", () => {
		const { props, store } = setup({ value: "a" });
		expect(store.value).toBe("a");
		props.value = null;
		flushSync();
		expect(store.popup.open).toBe(false);
	});

	it("keeps a closed popup mounted until unmount() after preventUnmountOnClose()", () => {
		const onOpenChangeComplete = vi.fn();
		const { store, platform } = setup({
			onOpenChangeComplete,
			onValueChange: (value, details) => {
				if (value == null) {
					details.preventUnmountOnClose();
				}
			},
		});
		store.setValue("a", press());
		flushSync();
		store.setValue(null, press());
		flushSync();
		expect(store.popup.awaitingUnmount).toBe(false);
		expect(store.popup.mounted).toBe(true);
		store.popup.unmount();
		flushSync();
		expect(store.popup.mounted).toBe(false);
		expect(onOpenChangeComplete).toHaveBeenCalledWith(false);
		platform.scheduler.runFrames();
	});

	it("asks the platform to return focus after a close, unless the pointer or focus left", () => {
		for (const [closeReason, returns] of [
			[REASONS.escapeKey, true],
			[REASONS.imperativeAction, true],
			[REASONS.triggerHover, false],
			[REASONS.outsidePress, false],
			[REASONS.focusOut, false],
		] as const) {
			const { store, platform } = setup();
			const { element } = addTrigger(store, platform, "a");
			const returnFocus = vi.fn();
			store.menuEvents.on("returnfocus", returnFocus);
			store.setValue("a", press());
			flushSync();
			store.claimContext("id-a", element);
			store.setValue(null, reason(closeReason));
			flushSync();
			finishClose(store, platform);
			expect(returnFocus.mock.calls.length).toBe(returns ? 1 : 0);
			expect(returnFocus.mock.calls[0]?.[0].trigger).toBe(returns ? element : undefined);
		}
	});

	it("routes an interaction's opening to its trigger and a close to the trigger owning the popup", () => {
		const { store, platform } = setup();
		const a = addTrigger(store, platform, "a");
		const b = addTrigger(store, platform, "b");
		store.popup.setOpen(true, hover(a.element), { eventType: "mouseenter" });
		flushSync();
		expect(store.value).toBe("a");
		store.claimContext("id-a", a.element);
		expect(store.hasActiveContext).toBe(true);
		// Without a Positioner, an open menu's interactions don't close it (an inline nested menu).
		store.popup.setOpen(false, hover());
		flushSync();
		expect(store.value).toBe("a");
		// With one, the close is routed to the trigger owning the popup.
		store.popup.setPositionerElement(element("positioner"));
		store.popup.setOpen(false, hover());
		flushSync();
		expect(store.value).toBe(null);
		expect(store.hasActiveContext).toBe(false);
		void b;
	});

	it("ignores a touch hover and the interactions of a disabled trigger", () => {
		const { store, platform } = setup();
		const a = addTrigger(store, platform, "a");
		const b = addTrigger(store, platform, "b", { disabled: true });
		a.trigger.setPointerType("touch" as PointerType);
		store.popup.setOpen(true, hover(a.element), { eventType: "mouseenter" });
		store.popup.setOpen(true, press(b.element), { eventType: "click" });
		flushSync();
		expect(store.popup.open).toBe(false);
		store.popup.setOpen(true, press(a.element), { eventType: "click" });
		flushSync();
		expect(store.value).toBe("a");
	});

	it("keeps a hover-opened item open on a press within the patient-click window", () => {
		const { store, platform } = setup();
		const a = addTrigger(store, platform, "a");
		// The platform's hover opening sets the open event.
		store.popup.setOpen(true, hover(a.element), { eventType: "mouseenter" });
		flushSync();
		expect(a.trigger.pressOpen(true)).toBe(true);
		platform.scheduler.advance(PATIENT_CLICK_THRESHOLD);
		expect(a.trigger.pressOpen(true)).toBe(false);
		// A press on another item's trigger always opens it.
		expect(a.trigger.pressOpen(false)).toBe(true);
	});

	it("switches an open menu to an activated trigger and records the direction", () => {
		const onValueChange = vi.fn();
		const { store, platform } = setup({ onValueChange });
		const a = addTrigger(store, platform, "a");
		const b = addTrigger(store, platform, "b");
		store.setValue("a", press());
		flushSync();
		const rects = { previous: { x: 0, y: 0 }, next: { x: 100, y: 0 } };
		expect(b.trigger.activate("mouseenter", { type: "mouseenter" }, rects)).toBe(true);
		flushSync();
		expect(store.value).toBe("b");
		expect(onValueChange).toHaveBeenLastCalledWith(
			"b",
			expect.objectContaining({ reason: REASONS.triggerHover }),
		);
		expect(store.activationDirection).toBe("right");
		// A finger's hover doesn't switch.
		a.trigger.setPointerType("touch");
		expect(a.trigger.activate("mouseenter", { type: "mouseenter" }, undefined)).toBe(false);
		flushSync();
		expect(store.value).toBe("b");
		store.setValue(null, press());
		flushSync();
		expect(store.activationDirection).toBe(null);
	});

	it("forgets a press opening when hovering switches items, so leaving closes it", () => {
		const { store, platform } = setup();
		const a = addTrigger(store, platform, "a");
		const b = addTrigger(store, platform, "b");
		store.popup.setOpen(true, press(a.element), { eventType: "click" });
		flushSync();
		expect(store.popup.openEventType).toBe("click");
		b.trigger.activate("mouseenter", { type: "mouseenter" }, undefined);
		expect(store.popup.openEvent).toBe(undefined);
	});

	it("is nested only inside another navigation menu, not inside another popup", () => {
		const parent = setup();
		expect(parent.store.state.nested).toBe(false);
		expect(setup({}, { parentNodeId: "popover" }).store.state.nested).toBe(false);
		expect(setup({}, { parent: parent.store, parentNodeId: "node" }).store.state.nested).toBe(true);
	});

	it("closes the menus around a nested one on a link press", () => {
		const parent = setup();
		parent.store.setValue("outer", press());
		flushSync();
		const { store } = setup({}, { parent: parent.store });
		store.setValue("inner", press());
		flushSync();
		store.setValue(null, reason(REASONS.linkPress));
		flushSync();
		expect(store.popup.open).toBe(false);
		expect(parent.store.popup.open).toBe(false);
	});

	it("makes an inert inline Viewport reachable again once the value changes", () => {
		const { store } = setup();
		store.setValue("a", press());
		flushSync();
		store.setViewportInert(true);
		store.setValue("b", press());
		flushSync();
		expect(store.viewportInert).toBe(false);
	});
});

describe("PositionerInstant", () => {
	it("skips transitions for an initial opening's first task and during a resize", () => {
		const platform = createFakePlatform();
		const instant = new PositionerInstant(true, platform.scheduler);
		expect(instant.instant).toBe(true);
		instant.opened();
		platform.scheduler.advance(0);
		expect(instant.instant).toBe(false);
		instant.resize();
		expect(instant.instant).toBe(true);
		platform.scheduler.advance(99);
		expect(instant.instant).toBe(true);
		platform.scheduler.advance(1);
		expect(instant.instant).toBe(false);
		instant.dispose();
	});
});
