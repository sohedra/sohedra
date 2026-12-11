// ActiveTrigger's anchor: the active trigger, or the last one after the popup unmounts, also
// when an effect teardown reads it; the trigger a close reports; and, on a popup's store, the
// trigger it claims and the unmounting trigger a Tooltip closes for.
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { ActiveTrigger } from "../../../src/foundation/popup/popup-active-trigger.svelte.js";
import { PopupTriggerMap } from "../../../src/foundation/popup/popup-trigger-map.js";
import type { ActiveTriggerProps } from "../../../src/foundation/popup/popup-types.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createPopover } from "../../kit/kit-popover.svelte.js";
import { element } from "../../kit/kit-stand-ins.js";
import { createTooltip, TRIGGER_DATA } from "../../kit/kit-tooltip.svelte.js";

type MutableProps = { -readonly [K in keyof ActiveTriggerProps]: ActiveTriggerProps[K] };

function setup() {
	const props = $state<MutableProps>({
		open: true,
		mounted: true,
		triggerId: undefined,
		defaultTriggerId: undefined,
	});
	const store = new ActiveTrigger(() => props, {
		triggers: new PopupTriggerMap(),
		reportTriggerChange: () => {},
	});
	root(() => store.connect());
	flushSync();
	return { props, store };
}

describe("ActiveTrigger", () => {
	describe("anchor", () => {
		it("keeps the last trigger after the popup unmounts", () => {
			const { props, store } = setup();
			const a = { name: "a" };
			store.set("a", a);
			flushSync();
			expect(store.anchor).toBe(a);
			props.mounted = false;
			props.open = false;
			flushSync();
			expect(store.element).toBeNull();
			expect(store.anchor).toBe(a);
			store.forgetLastTrigger();
			flushSync();
			expect(store.anchor).toBeNull();
		});

		// Svelte re-runs a derived read in an effect teardown with the values from before the flush.
		// An anchor remembered while deriving rewound to the previous trigger there.
		it("keeps the current trigger when an effect teardown reads it", () => {
			const { props, store } = setup();
			const a = { name: "a" };
			const b = { name: "b" };
			store.set("a", a);
			flushSync();
			const seen: unknown[] = [];
			root(() => {
				$effect(() => {
					void store.anchor;
					return () => {
						seen.push(store.anchor);
					};
				});
			});
			flushSync();
			store.set("b", b);
			flushSync();
			expect(store.anchor).toBe(b);
			props.mounted = false;
			props.open = false;
			flushSync();
			expect(seen).toContain(a);
			expect(store.anchor).toBe(b);
		});
	});

	describe("closeTrigger", () => {
		function setupRegistered() {
			const triggers = new PopupTriggerMap();
			const store = new ActiveTrigger(
				() => ({ open: true, mounted: true, triggerId: undefined, defaultTriggerId: undefined }),
				{ triggers, reportTriggerChange: () => {} },
			);
			return { triggers, store };
		}

		it("is the element registered under the active id, not the one the id was set with", () => {
			const { triggers, store } = setupRegistered();
			const replacement = { name: "a, again" };
			store.set("a", { name: "a" });
			triggers.add("a", replacement);

			expect(store.closeTrigger()).toBe(replacement);
		});

		it("is none once the active trigger unregistered", () => {
			const { store } = setupRegistered();
			store.set("a", { name: "a" });

			expect(store.closeTrigger()).toBeUndefined();
		});

		it("is the unregistered element the popup is open from, without an active id", () => {
			const { store } = setupRegistered();
			const anchor = { name: "anchor" };
			store.set(null, anchor);

			expect(store.closeTrigger()).toBe(anchor);
		});
	});

	describe("on a Popover's store, which keeps an unmounted active trigger", () => {
		it("claims the only registered trigger when a closed popup opens", () => {
			const { props, store } = createPopover({ open: false });
			const trigger = element("trigger");

			onTestFinished(
				store.popup.registerTrigger("trigger", trigger, {
					payload: undefined,
					disabled: false,
					openOnHover: false,
					closeDelay: 0,
				}),
			);
			flushSync();

			expect(store.popup.triggers.getById("trigger")).toBe(trigger);
			expect(store.popup.activeTriggerId).toBe(null);

			props.open = true;
			flushSync();

			expect(store.popup.activeTriggerId).toBe("trigger");
			expect(store.popup.activeTriggerElement).toBe(trigger);
		});
	});

	describe("on a Tooltip's store, which closes when its active trigger unmounts", () => {
		/** The tooltip open from outside, its `onOpenChange` spy writing `open` back. */
		function setupTooltip() {
			const { props, store, scheduler } = createTooltip({ open: false });
			const setOpen = vi.fn((open: boolean) => {
				props.open = open;
			});
			props.onOpenChange = setOpen;
			const register = (id: string, trigger: Element) =>
				store.popup.registerTrigger(id, trigger, TRIGGER_DATA);
			return { props, store, scheduler, setOpen, register };
		}

		it.each([
			["a different unresolved id", "second"],
			["no active trigger", null],
		] as const)(
			"keeps the popup open when ownership returns to a pending trigger after %s",
			(_description, pendingTriggerId) => {
				const { props, store, scheduler, setOpen, register } = setupTooltip();
				const first = element("first");
				const replacement = element("replacement");

				props.open = true;
				store.popup.activeTrigger.set("first", first);
				const unregisterFirst = register("first", first);
				flushSync();

				store.popup.triggers.delete("first");
				store.popup.activeTrigger.set(pendingTriggerId, null);
				flushSync();

				unregisterFirst();
				flushSync();

				store.popup.activeTrigger.set("first", null);
				flushSync();

				scheduler.runMicrotasks();

				expect(store.popup.open).toBe(true);
				expect(setOpen).not.toHaveBeenCalled();

				register("first", replacement);
				flushSync();

				expect(store.popup.triggers.getById("first")).toBe(replacement);
				expect(store.popup.open).toBe(true);
				expect(setOpen).not.toHaveBeenCalled();
			},
		);

		it("closes when the active trigger unmounts after registering in a count-neutral commit", () => {
			const { props, store, scheduler, setOpen, register } = setupTooltip();
			const first = element("first");
			const second = element("second");

			props.open = true;
			store.popup.activeTrigger.set("first", first);
			const unregisterFirst = register("first", first);
			flushSync();

			// Ownership moves to a trigger that has not registered yet: the popup stays open (pending).
			store.popup.activeTrigger.set("second", null);
			flushSync();

			scheduler.runMicrotasks();

			expect(store.popup.open).toBe(true);
			expect(setOpen).not.toHaveBeenCalled();

			// "first" goes and "second" comes in one commit: the trigger count stays the same, and only
			// the forwarded active trigger element runs the reconciliation again.
			unregisterFirst();
			const unregisterSecond = register("second", second);
			flushSync();

			scheduler.runMicrotasks();

			expect(store.popup.triggers.getById("second")).toBe(second);
			expect(store.popup.activeTriggerElement).toBe(second);
			expect(store.popup.open).toBe(true);
			expect(setOpen).not.toHaveBeenCalled();

			// The now-registered active trigger unmounts: the popup closes.
			unregisterSecond();
			flushSync();
			scheduler.runMicrotasks();
			flushSync();

			expect(setOpen).toHaveBeenCalledTimes(1);
			expect(setOpen).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.none }),
			);
			expect(store.popup.open).toBe(false);
			expect(store.popup.activeTriggerId).toBe(null);
			expect(store.popup.activeTriggerElement).toBe(null);
		});

		it("keeps the popup open when the active trigger is replaced with the same id", () => {
			const { props, store, scheduler, setOpen, register } = setupTooltip();
			const first = element("first");
			const replacement = element("replacement");
			const second = element("second");

			props.open = true;
			store.popup.activeTrigger.set("first", first);
			const unregisterFirst = register("first", first);
			register("second", second);
			flushSync();

			expect(store.popup.activeTriggerId).toBe("first");
			expect(store.popup.activeTriggerElement).toBe(first);

			unregisterFirst();
			register("first", replacement);
			flushSync();

			scheduler.runMicrotasks();

			expect(store.popup.triggers.getById("first")).toBe(replacement);
			expect(store.popup.triggers.getById("second")).toBe(second);
			expect(store.popup.triggers.size).toBe(2);
			expect(store.popup.activeTriggerId).toBe("first");
			expect(store.popup.activeTriggerElement).toBe(replacement);
			expect(store.popup.open).toBe(true);
			expect(setOpen).not.toHaveBeenCalled();
		});
	});
});
