// PopoverStore: an open change with its callback, cancel and reasons, the active trigger, the
// instant type, unmounting, a trigger press and a close, its parts' state, the trigger focus
// guards, a change it reports, and the handle that drives it imperatively.
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import {
	createPopoverHandle,
	PATIENT_CLICK_THRESHOLD,
	type PopoverRootChangeEventDetails,
	type PopoverStore,
} from "../../../src/components/popover/index.js";
import {
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import {
	HANDLE_ATTACH,
	HANDLE_STORE,
	PopupTriggerStore,
} from "../../../src/foundation/popup/index.js";
import { initialPosition, PositionerStore } from "../../../src/foundation/position/index.js";
import { track } from "../../kit/kit-effects.svelte.js";
import { createPopover, type PopoverProps } from "../../kit/kit-popover.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** The store as Popover.Root builds it, connected; time comes from `scheduler`, which tests step. */
function setup(initial: Partial<PopoverProps> = {}) {
	return createPopover(initial);
}

const press = (trigger?: Element) =>
	createChangeEventDetails(REASONS.triggerPress, event() as MouseEvent, trigger);

/** A trigger registered with the store, as Popover.Trigger registers it. */
function register(store: PopoverStore, id: string) {
	const trigger = element(id);
	onTestFinished(
		store.popup.registerTrigger(id, trigger, {
			payload: undefined,
			disabled: false,
			openOnHover: false,
			closeDelay: 0,
		}),
	);
	flushSync();
	return trigger;
}

/** A press on `trigger`, by a pointer or (`keyboard`) by Enter or Space; `disabled` is the trigger's. */
function pressTrigger(
	store: PopoverStore,
	trigger: Element,
	{ keyboard = false, disabled = false }: { keyboard?: boolean; disabled?: boolean } = {},
) {
	const accepted = store.pressTrigger(
		{ element: trigger, disabled },
		createChangeEventDetails(
			REASONS.triggerPress,
			event("click", { detail: keyboard ? 0 : 1 }) as MouseEvent,
			trigger,
		),
		{ keyboardClick: keyboard, eventType: "click" },
	);
	flushSync();
	return accepted;
}

describe("PopoverStore", () => {
	it("calls onOpenChange first, then commits open, the reason and the active trigger", () => {
		const onOpenChange = vi.fn();
		const { props, store } = setup({ onOpenChange });
		const trigger = element("t");
		store.popup.triggers.add("t", trigger);
		store.popup.setOpen(true, press(trigger), { eventType: "click" });
		expect(onOpenChange).toHaveBeenCalledWith(
			true,
			expect.objectContaining({ reason: "trigger-press" }),
		);
		expect(store.popup.open).toBe(true);
		expect(props.open).toBe(true);
		expect(store.popup.activeTriggerId).toBe("t");
		expect(store.popup.activeTriggerElement).toBe(trigger);
		expect(store.popup.openChangeReason).toBe("trigger-press");
		expect(store.popup.activeTrigger.isOpenedBy("t")).toBe(true);
		expect(store.popup.triggerPopupId("t")).toBe("popup");
	});

	it("keeps the popup closed when onOpenChange cancels", () => {
		const { store } = setup({
			onOpenChange: (_open, details) => details.cancel(),
		});
		store.popup.setOpen(true, press(), { eventType: "click" });
		expect(store.popup.open).toBe(false);
		expect(store.popup.mounted).toBe(false);
	});

	it("emits the open-change event before committing", () => {
		const { store } = setup();
		const seen: boolean[] = [];
		store.popup.events.on("openchange", () => seen.push(store.popup.open));
		store.popup.setOpen(true, press(), { eventType: "click" });
		expect(seen).toEqual([false]);
	});

	it("keeps the trigger of a closing popup, so focus can return to it", () => {
		const { store } = setup();
		const trigger = element("t");
		store.popup.triggers.add("t", trigger);
		store.popup.setOpen(true, press(trigger), { eventType: "click" });
		// Mounted once the open state renders (an open and close in one flush never mounts).
		flushSync();
		store.popup.setOpen(
			false,
			createChangeEventDetails(REASONS.escapeKey, event("keydown") as KeyboardEvent),
		);
		expect(store.popup.activeTriggerId).toBe("t");
		expect(store.popup.activeTriggerElement).toBe(trigger);
		expect(store.popup.instantType).toBe("dismiss");
	});

	it("stays mounted after a close with preventUnmountOnClose() until unmount()", () => {
		const onOpenChangeComplete = vi.fn();
		const { store } = setup({
			defaultOpen: true,
			onOpenChangeComplete,
			onOpenChange: (open, details) => {
				if (!open) {
					details.preventUnmountOnClose();
				}
			},
		});
		store.popup.setOpen(
			false,
			createChangeEventDetails(REASONS.outsidePress, event() as MouseEvent),
		);
		expect(store.popup.open).toBe(false);
		expect(store.popup.mounted).toBe(true);
		expect(store.popup.preventUnmountingOnClose).toBe(true);
		store.popup.unmount();
		expect(store.popup.mounted).toBe(false);
		expect(store.popup.preventUnmountingOnClose).toBe(false);
		expect(onOpenChangeComplete).toHaveBeenCalledExactlyOnceWith(false);
		store.popup.unmount();
		expect(onOpenChangeComplete).toHaveBeenCalledTimes(1);
	});

	it("ignores unmount() while open", () => {
		const { store } = setup({ defaultOpen: true });
		store.popup.unmount();
		expect(store.popup.mounted).toBe(true);
	});

	it("fills a close press's trigger from the active trigger", () => {
		let seen: PopoverRootChangeEventDetails<PlatformTypes> | undefined;
		const { store } = setup({
			onOpenChange: (_open, details) => {
				seen = details;
			},
		});
		const trigger = element("t");
		store.popup.triggers.add("t", trigger);
		store.popup.setOpen(true, press(trigger), { eventType: "click" });
		store.popup.setOpen(false, createChangeEventDetails(REASONS.closePress, event() as MouseEvent));
		expect(seen?.trigger).toBe(trigger);
	});

	it("claims the only registered trigger for a popup opened without one", () => {
		const { store } = setup({ defaultOpen: true });
		const trigger = element("t");
		store.popup.triggers.add("t", trigger);
		flushSync();
		expect(store.popup.activeTriggerId).toBe("t");
		expect(store.popup.activeTriggerElement).toBe(trigger);
	});

	it("doesn't claim a trigger for an open request that deliberately had none", () => {
		const { store } = setup();
		store.popup.triggers.add("t", element("t"));
		store.popup.openImperatively(true, event("sohedra"), undefined);
		flushSync();
		expect(store.popup.open).toBe(true);
		expect(store.popup.activeTriggerId).toBe(null);
		expect(store.popup.triggerPopupId("t")).toBeUndefined();
	});

	it("prefers the triggerId prop over the active trigger", () => {
		const { props, store } = setup({ triggerId: "b" });
		store.popup.triggers.add("a", element("a"));
		store.popup.setOpen(true, press(element("a")), { eventType: "click" });
		expect(store.popup.activeTriggerId).toBe("b");
		props.triggerId = undefined;
		expect(store.popup.activeTriggerId).toBe(null);
	});

	it("marks keyboard trigger presses, dismissals and focus-outs as instant", () => {
		const { store } = setup();
		store.popup.setOpen(true, press(), { keyboardClick: true, eventType: "click" });
		expect(store.popup.instantType).toBe("click");
		store.popup.setOpen(
			false,
			createChangeEventDetails(REASONS.focusOut, event("focusout") as FocusEvent),
		);
		expect(store.popup.instantType).toBe("focus");
		store.popup.setOpen(true, press(), { eventType: "click" });
		expect(store.popup.instantType).toBeUndefined();
	});

	it("shows `dismiss` while closing by Escape, and not in the next opening from outside", () => {
		const { props, store } = setup();
		store.popup.setOpen(true, press(), { eventType: "click" });
		flushSync();
		store.popup.setOpen(
			false,
			createChangeEventDetails(REASONS.escapeKey, event("keydown") as KeyboardEvent),
		);
		flushSync();
		expect(store.popup.transitionStatus).toBe("ending");
		expect(store.popup.instantType).toBe("dismiss");

		props.open = true;
		expect(store.popup.instantType).toBeUndefined();
		flushSync();
		expect(store.popup.instantType).toBeUndefined();
	});

	it("does not show `focus` from a focus-out close in the next opening from outside", () => {
		const { props, store } = setup();
		store.popup.setOpen(true, press(), { eventType: "click" });
		store.popup.setOpen(
			false,
			createChangeEventDetails(REASONS.focusOut, event("focusout") as FocusEvent),
		);
		flushSync();
		props.open = true;
		flushSync();
		expect(store.popup.instantType).toBeUndefined();
	});

	it("drops trigger-change once closed", () => {
		const { store } = setup({ defaultOpen: true });
		store.popup.setInstantType("trigger-change");
		expect(store.popup.instantType).toBe("trigger-change");
		store.popup.setOpen(false, press());
		expect(store.popup.instantType).toBeUndefined();
	});

	it("sticks a hover-opened popover open for the patient-click threshold", () => {
		const { store, scheduler } = setup();
		const hover = () =>
			store.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.triggerHover, event("mouseenter") as MouseEvent),
			);
		// The flag has no setter: a first hover opening's threshold clears it.
		hover();
		scheduler.advance(PATIENT_CLICK_THRESHOLD);
		hover();
		expect(store.stickIfOpen).toBe(true);
		scheduler.advance(PATIENT_CLICK_THRESHOLD);
		expect(store.stickIfOpen).toBe(false);
	});

	it("clears the open method once closed", () => {
		const { store } = setup();
		store.popup.setOpenMethod("keyboard");
		store.popup.setOpen(true, press(), { eventType: "click" });
		flushSync();
		expect(store.popup.openMethod).toBe("keyboard");
		store.popup.setOpen(false, press());
		flushSync();
		expect(store.popup.openMethod).toBe(null);
	});

	it("keeps the open method a press recorded while the closed popup's triggers change", () => {
		// It is cleared on `open` alone: a press that moves the anchor (Combobox's trigger)
		// registers a trigger before the popup opens.
		const { store } = setup();
		store.popup.setOpenMethod("touch");
		store.popup.triggers.add("t", element("t"));
		flushSync();
		expect(store.popup.openMethod).toBe("touch");
	});

	it("traps focus only when modal with a Close part", () => {
		const { store } = setup({ modal: true });
		expect(store.popup.focusManagerModal).toBe(false);
		const release = store.closeParts.register();
		expect(store.popup.focusManagerModal).toBe(true);
		release();
		expect(store.popup.focusManagerModal).toBe(false);
	});

	describe("pressTrigger", () => {
		it("opens a closed popover from the pressed trigger", () => {
			const { store } = setup();
			const trigger = register(store, "t");
			expect(pressTrigger(store, trigger)).toBe(true);
			expect(store.popup.open).toBe(true);
			expect(store.popup.activeTrigger.isOpenedBy("t")).toBe(true);
		});

		it("closes the popover from the trigger that owns it", () => {
			const { store } = setup();
			const trigger = register(store, "t");
			pressTrigger(store, trigger);
			pressTrigger(store, trigger);
			expect(store.popup.open).toBe(false);
		});

		it("moves an open popover to another trigger that is pressed", () => {
			const { store } = setup();
			const first = register(store, "a");
			const second = register(store, "b");
			pressTrigger(store, first);
			pressTrigger(store, second);
			expect(store.popup.open).toBe(true);
			expect(store.popup.activeTrigger.isOpenedBy("b")).toBe(true);
		});

		it("skips the transitions of a press without a pointer", () => {
			const { store } = setup();
			const trigger = register(store, "t");
			pressTrigger(store, trigger, { keyboard: true });
			expect(store.popup.instantType).toBe("click");
		});

		it("disables the popover", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			const trigger = register(store, "t");
			expect(pressTrigger(store, trigger, { disabled: true })).toBe(false);
			expect(store.popup.open).toBe(false);
			pressTrigger(store, trigger);
			expect(pressTrigger(store, trigger, { disabled: true })).toBe(false);
			expect(store.popup.open).toBe(true);
			expect(onOpenChange).toHaveBeenCalledTimes(1);
		});

		it("returns false when onOpenChange cancels the press", () => {
			const onOpenChange = vi.fn((_open: boolean, details: { cancel(): void }) => details.cancel());
			const { store } = setup({ onOpenChange });
			const trigger = register(store, "t");
			expect(pressTrigger(store, trigger)).toBe(false);
			expect(store.popup.open).toBe(false);
		});
	});

	describe("close", () => {
		it("closes an open popover with the given reason", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ defaultOpen: true, onOpenChange });
			expect(
				store.close(
					createChangeEventDetails(REASONS.closePress, event("click", { detail: 1 }) as MouseEvent),
				),
			).toBe(true);
			flushSync();
			expect(store.popup.open).toBe(false);
			expect(onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.closePress }),
			);
		});
	});

	describe("pressClose", () => {
		const closePress = () =>
			createChangeEventDetails(REASONS.closePress, event("click", { detail: 1 }) as MouseEvent);

		it("closes an open popover from a Close part", () => {
			const { store } = setup({ defaultOpen: true });
			expect(store.pressClose({ disabled: false }, closePress())).toBe(true);
			flushSync();
			expect(store.popup.open).toBe(false);
		});

		it("refuses a disabled Close part", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ defaultOpen: true, onOpenChange });
			expect(store.pressClose({ disabled: true }, closePress())).toBe(false);
			flushSync();
			expect(store.popup.open).toBe(true);
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	describe("part state", () => {
		it("gives a trigger its disabled flag and whether the popover is open from it", () => {
			const { store } = setup();
			const trigger = register(store, "t");
			register(store, "other");
			// The state of a trigger part with this id and `disabled` prop, as Popover.Trigger reads it.
			const triggerState = (id: string, disabled: boolean) =>
				new PopupTriggerStore(() => ({ popup: store.popup, id, disabled })).state;
			expect(triggerState("t", true)).toEqual({ disabled: true, open: false });
			pressTrigger(store, trigger);
			expect(triggerState("t", false)).toEqual({ disabled: false, open: true });
			expect(triggerState("other", false)).toEqual({ disabled: false, open: false });
		});

		it("gives the Backdrop the open state and the transition status", () => {
			const { store } = setup({ defaultOpen: true });
			expect(store.backdropState).toEqual({
				open: true,
				transitionStatus: store.popup.transitionStatus,
			});
		});

		it("lets the pointer through the Backdrop of a hover-opened popover only", () => {
			const { store } = setup();
			const trigger = register(store, "t");
			store.popup.setOpen(
				true,
				createChangeEventDetails(
					REASONS.triggerHover,
					event("mouseenter", { detail: 1 }) as MouseEvent,
					trigger,
				),
				{
					eventType: "mouseenter",
				},
			);
			flushSync();
			expect(store.backdropPassesPointer).toBe(true);
			store.popup.setOpen(
				false,
				createChangeEventDetails(REASONS.outsidePress, event("click", { detail: 1 }) as MouseEvent),
			);
			flushSync();
			pressTrigger(store, trigger);
			expect(store.backdropPassesPointer).toBe(false);
		});

		it("gives the Popup and the Arrow the popover's state and the Positioner's placement", () => {
			const { store } = setup({ defaultOpen: true });
			const positioner = new PositionerStore(() => ({ keepMounted: false }), {
				initial: initialPosition({ side: "top", align: "start", rtl: false }),
				popup: store.popup,
			});
			expect(positioner.popupState).toEqual({
				open: true,
				side: "top",
				align: "start",
				instant: store.popup.instantType,
				transitionStatus: store.popup.transitionStatus,
			});
			expect(positioner.arrowState).toEqual({
				open: true,
				side: "top",
				align: "start",
				uncentered: positioner.arrowUncentered,
			});
		});
	});

	describe("hasTriggerFocusGuards", () => {
		/** The store with one registered trigger, `t`, and the two ways to open it from `t`. */
		function setupWithTrigger(initial: Partial<PopoverProps> = {}) {
			const { store } = setup(initial);
			const trigger = element("t");
			store.popup.triggers.add("t", trigger);
			flushSync();
			return {
				store,
				hover() {
					store.popup.setOpen(
						true,
						createChangeEventDetails(
							REASONS.triggerHover,
							event("mouseenter") as MouseEvent,
							trigger,
						),
						{ eventType: "mouseenter" },
					);
					flushSync();
				},
				press() {
					store.popup.setOpen(
						true,
						createChangeEventDetails(REASONS.triggerPress, event("click") as MouseEvent, trigger),
						{ eventType: "click" },
					);
					flushSync();
				},
			};
		}

		it("is true for the trigger that a press opened the popover from", () => {
			const { store, press } = setupWithTrigger();
			expect(store.popup.hasTriggerFocusGuards("t")).toBe(false);
			press();
			expect(store.popup.hasTriggerFocusGuards("t")).toBe(true);
			expect(store.popup.hasTriggerFocusGuards("other")).toBe(false);
		});

		it("is false while a hover holds the popover open, as its focus management is off", () => {
			const { store, hover } = setupWithTrigger();
			hover();
			expect(store.popup.open).toBe(true);
			expect(store.popup.focusManagerDisabled).toBe(true);
			expect(store.popup.hasTriggerFocusGuards("t")).toBe(false);
		});

		it("turns true once a press takes over a hover-opened popover", () => {
			const { store, hover, press } = setupWithTrigger();
			hover();
			press();
			expect(store.popup.open).toBe(true);
			expect(store.popup.focusManagerDisabled).toBe(false);
			expect(store.popup.hasTriggerFocusGuards("t")).toBe(true);
		});

		it("is false for a popover that traps focus", () => {
			const { store, press } = setupWithTrigger({ modal: true });
			store.closeParts.register();
			press();
			expect(store.popup.hasTriggerFocusGuards("t")).toBe(false);
		});
	});
});

describe("PopoverHandle", () => {
	it("holds the store while its Root is connected", () => {
		const handle = createPopoverHandle();
		const { store } = setup({ handle });
		expect(handle[HANDLE_STORE]).toBe(store);
	});

	it("ignores imperative calls while no root is attached, and follows the attached root", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const handle = createPopoverHandle();
		const detached = handle[HANDLE_STORE];
		handle.open("x");
		expect(warn).toHaveBeenCalled();
		expect(handle.isOpen).toBe(false);
		const { store, scheduler } = setup();
		const detach = handle[HANDLE_ATTACH](store, scheduler);
		expect(handle[HANDLE_STORE]).toBe(store);
		const trigger = element("x");
		store.popup.triggers.add("x", trigger);
		handle.open("x");
		expect(handle.isOpen).toBe(true);
		expect(store.popup.activeTriggerElement).toBe(trigger);
		handle.close();
		expect(handle.isOpen).toBe(false);
		detach();
		expect(handle[HANDLE_STORE]).toBe(detached);
		warn.mockRestore();
	});

	it("throws when opened with an unregistered trigger id", () => {
		const handle = createPopoverHandle();
		const { store, scheduler } = setup();
		handle[HANDLE_ATTACH](store, scheduler);
		expect(() => handle.open("missing")).toThrow(/no matching trigger is registered/);
	});

	it("gives its changes the event the root attached it with, and records an imperative open", () => {
		const onOpenChange = vi.fn();
		const handle = createPopoverHandle();
		const imperative = event("sohedra");
		const { store, scheduler } = createPopover(
			{ onOpenChange },
			{ imperativeEvent: () => imperative },
		);
		handle[HANDLE_ATTACH](store, scheduler);
		store.popup.triggers.add("x", element("x"));
		handle.open("x");
		expect(onOpenChange).toHaveBeenLastCalledWith(
			true,
			expect.objectContaining({ reason: REASONS.imperativeAction, event: imperative }),
		);
		expect(store.popup.openEventType).toBe(REASONS.imperativeAction);
		// Not click-like: a press on the owning trigger keeps an imperatively opened popover open.
		expect(store.pressOpen(true)).toBe(true);
		handle.close();
		expect(onOpenChange).toHaveBeenLastCalledWith(
			false,
			expect.objectContaining({ reason: REASONS.imperativeAction, event: imperative }),
		);
	});

	it("opens from an effect that a later close doesn't run again", () => {
		const handle = createPopoverHandle();
		const { store, scheduler } = setup();
		handle[HANDLE_ATTACH](store, scheduler);
		store.popup.triggers.add("x", element("x"));

		const opening = track(() => handle.open("x"));
		expect(store.popup.open).toBe(true);

		store.close(createChangeEventDetails(REASONS.closePress, event() as MouseEvent));
		flushSync();
		expect(store.popup.open).toBe(false);
		expect(opening.runs).toHaveLength(1);
	});
});
