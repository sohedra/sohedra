// SelectStore: defaults, ids, its field and labelable, the open pipeline with Select's own closes,
// trigger and item presses with their refusals, a text on the hidden input, the highlight, measured
// elements, scroll arrows, item-aligned placement, and its parts' state.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import type { SelectRootOpenChangeEventDetails } from "../../../src/components/select/index.js";
import { NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { initialPosition, PositionerStore } from "../../../src/foundation/position/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";
import { keyInput } from "../../kit/kit-list.js";
import { createSelect, type SelectOptions, type SelectProps } from "../../kit/kit-select.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** The store as Select.Root builds it, connected, with the items `a`, `b` and `c`. */
function setup(initial: Partial<SelectProps> = {}, options: SelectOptions = {}) {
	const onOpenChange = vi.fn();
	const onValueChange = vi.fn();
	const select = createSelect({ onOpenChange, onValueChange, ...initial }, options);
	const items = select.addItems(["a", "b", "c"]);
	return { ...select, items, onOpenChange, onValueChange };
}

type Select = ReturnType<typeof setup>["store"];

/** Opens the select by a press on its trigger. */
function open(store: Select, eventType: "click" | "mousedown" | "keydown" = "click") {
	store.popup.setOpen(true, changeDetails(REASONS.triggerPress, eventType), { eventType });
	flushSync();
}

/** Closes the select for `reason`, then ends its exit as the platform does. */
function close(store: Select, reason: string = REASONS.triggerPress) {
	store.popup.setOpen(false, changeDetails(reason));
	flushSync();
	store.popup.unmount();
	flushSync();
}

const itemClick = () => event("click") as PlatformTypes["events"]["item-press"];

/** A Positioner placed on `side`, as Select.Positioner measures it. */
function positioner(store: Select, side: "top" | "bottom" = "bottom") {
	return new PositionerStore(() => ({ keepMounted: false }), {
		initial: initialPosition({ side, align: "start", rtl: false }),
		popup: store.popup,
	});
}

/** A labelable around the select, as Field.Root gives it. */
const fieldLabelable = {
	...NULL_LABELABLE,
	isNull: false,
	controlId: "field-control",
	labelId: "field-label",
	registerControlId: () => {},
};

describe("SelectStore", () => {
	it("applies the defaults", () => {
		const { store } = setup();
		expect(store.popup.open).toBe(false);
		expect(store.disabled).toBe(false);
		expect(store.readOnly).toBe(false);
		expect(store.required).toBe(false);
		expect(store.modal).toBe(true);
		expect(store.highlightItemOnHover).toBe(true);
		expect(store.activeIndex).toBe(null);
		expect(store.typing).toBe(false);
		expect(store.portalMounted).toBe(false);
		expect(store.scrollArrows.rendered).toBe(false);
		expect(store.valueState).toEqual({ value: null, placeholder: true });
		expect(store.iconState).toEqual({ open: false });
	});

	it("never opens or closes on hover, never traps focus and renders no focus guards", () => {
		const { store } = setup();
		expect(store.popup.hoverPopupEnabled).toBe(false);
		expect(store.popup.triggerHoverEnabled(false, false)).toBe(false);
		expect(store.popup.closeDelay).toBe(0);
		expect(store.popup.focusManagerModal).toBe(false);
		expect(store.popup.hasTriggerFocusGuards(undefined)).toBe(false);
	});

	it("focuses the popup itself first unless given an initial focus", () => {
		const { store } = setup();
		const target = element("target");
		expect(store.popup.resolveInitialFocus(undefined)).toBe(true);
		expect(store.popup.resolveInitialFocus(target)).toBe(target);
	});

	describe("ids", () => {
		it("takes its id from the prop, else its default, and derives the list's and the input's", () => {
			const { store, props } = setup();
			expect(store.id).toBe("select");
			props.id = "fruit";
			expect(store.id).toBe("fruit");
			expect(store.listId).toBe("fruit-list");
			expect(store.hiddenInputId).toBe("fruit-hidden-input");
		});

		it("gives a named single select's hidden input no id, and a multiple one's always", () => {
			const { store, props } = setup({ name: "fruit" });
			expect(store.hiddenInputId).toBeUndefined();
			props.multiple = true;
			expect(store.hiddenInputId).toBe("select-hidden-input");
		});

		it("takes its id and aria-labelledby from its labelable, else from Select.Label", () => {
			expect(setup({ id: "own" }, { labelable: fieldLabelable }).store.id).toBe("field-control");
			const { store } = setup({}, { labelable: fieldLabelable });
			expect(store.labelledBy).toBe("field-label");
			const plain = setup();
			plain.store.labelId.claim({}, "select-label");
			expect(plain.store.labelledBy).toBe("select-label");
		});
	});

	describe("in a field", () => {
		it("is disabled by its field and submits under the field's name", () => {
			const { field, state } = fieldStandIn({ name: "field-name" });
			const { store } = setup({ name: "own" }, { field });
			expect(store.formName).toBe("field-name");
			expect(store.disabled).toBe(false);
			state.disabled = true;
			expect(store.disabled).toBe(true);
		});

		it("is disabled by a disabled fieldset outside a Field", () => {
			expect(setup({}, { fieldset: { isNull: false, disabled: true } }).store.disabled).toBe(true);
			expect(setup({}, { fieldset: { isNull: false, disabled: false } }).store.disabled).toBe(
				false,
			);
		});

		it("touches its field and validates on blur in onBlur mode", () => {
			const { field } = fieldStandIn({ validationMode: "onBlur" });
			const { store } = setup({ defaultValue: "b" }, { field });
			store.triggerBlurred();
			expect(field.setTouched).toHaveBeenCalledWith(true);
			expect(field.blur).toHaveBeenCalledWith(store.selection.link);
			expect(field.commit).toHaveBeenCalledWith("b");
		});

		it.each([[REASONS.focusOut], [REASONS.outsidePress]])(
			"blurs its field when it closes by %s",
			(reason) => {
				const { field } = fieldStandIn();
				const { store } = setup({}, { field });
				open(store);
				store.popup.setOpen(false, changeDetails(reason));
				expect(field.setTouched).toHaveBeenCalledWith(true);
			},
		);

		it("leaves its field alone when it closes otherwise", () => {
			const { field } = fieldStandIn();
			const { store } = setup({}, { field });
			open(store);
			store.popup.setOpen(false, changeDetails(REASONS.escapeKey));
			expect(field.setTouched).not.toHaveBeenCalled();
		});
	});

	describe("the open pipeline", () => {
		it("opens through onOpenChange and mounts its popup", () => {
			const { store, props, onOpenChange } = setup();
			open(store);
			expect(onOpenChange).toHaveBeenCalledWith(
				true,
				expect.objectContaining({ reason: REASONS.triggerPress }),
			);
			expect(store.popup.open).toBe(true);
			expect(props.open).toBe(true);
			expect(store.popup.mounted).toBe(true);
			expect(store.portalMounted).toBe(true);
			expect(store.iconState).toEqual({ open: true });
		});

		it("drops a close of a closed select before onOpenChange", () => {
			const { store, onOpenChange } = setup();
			const details = changeDetails(REASONS.outsidePress);
			expect(store.popup.setOpen(false, details)).toBe(false);
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(store.popup.open).toBe(false);
		});

		it("closes from close(), and does nothing while closed", () => {
			const { store, onOpenChange } = setup();
			store.close(event());
			expect(onOpenChange).not.toHaveBeenCalled();
			open(store);
			store.close(event());
			expect(store.popup.open).toBe(false);
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.imperativeAction }),
			);
		});

		it("keeps how it was opened while it closes", () => {
			const { store } = setup();
			open(store);
			store.popup.setOpenMethod("touch");
			flushSync();
			expect(store.popup.openMethod).toBe("touch");
			store.popup.setOpen(false, changeDetails());
			flushSync();
			expect(store.popup.openMethod).toBe("touch");
		});

		it("forgets the highlight, the scroll arrows and a fallback once unmounted", () => {
			const { store } = setup();
			open(store);
			store.setActiveIndex(1);
			store.scrollArrows.measure(300, 100, 100);
			store.fallBackToAnchoredPosition();
			close(store);
			expect(store.activeIndex).toBe(null);
			expect(store.scrollArrows.upVisible).toBe(false);
			expect(store.scrollArrows.downVisible).toBe(false);
			store.alignItemWithTriggerClaim.claim({}, true);
			open(store);
			expect(store.alignItemWithTriggerActive).toBe(true);
		});

		it("follows the open state for its parts: backdrop, pointer, inert and focus manager", () => {
			const { store, props } = setup();
			expect(store.popup.positionerIgnoresPointer).toBe(true);
			expect(store.popup.positionerInert).toBe(true);
			expect(store.popup.focusManagerDisabled).toBe(true);
			expect(store.internalBackdropMounted).toBe(false);
			open(store);
			expect(store.popup.positionerIgnoresPointer).toBe(false);
			expect(store.popup.positionerInert).toBe(false);
			expect(store.popup.focusManagerDisabled).toBe(false);
			expect(store.internalBackdropMounted).toBe(true);
			expect(store.popup.anchoredScrollLockEnabled).toBe(true);
			expect(store.backdropState).toEqual({ open: true, transitionStatus: "starting" });
			props.modal = false;
			expect(store.internalBackdropMounted).toBe(false);
			expect(store.popup.anchoredScrollLockEnabled).toBe(false);
		});
	});

	describe("pressOpen", () => {
		it("opens a closed select, and closes one a press opened", () => {
			const { store } = setup();
			expect(store.pressOpen({ press: "mousedown", isAnchor: true })).toBe(true);
			open(store, "mousedown");
			expect(store.pressOpen({ press: "mousedown", isAnchor: true })).toBe(false);
		});

		it("keeps a select a key opened open on mousedown, and opens it from another anchor", () => {
			const { store } = setup();
			open(store, "keydown");
			expect(store.pressOpen({ press: "mousedown", isAnchor: true })).toBe(true);
			expect(store.pressOpen({ press: "click", isAnchor: true })).toBe(false);
			expect(store.pressOpen({ press: "click", isAnchor: false })).toBe(true);
		});
	});

	describe("pressItem", () => {
		it("selects the item and closes, telling the popup's interactions of the close", () => {
			const { store, onValueChange, onOpenChange } = setup();
			const announced = vi.fn();
			store.popup.events.on("openchange", announced);
			open(store);
			announced.mockClear();
			expect(store.pressItem("b", itemClick())).toBe(true);
			expect(onValueChange).toHaveBeenCalledWith(
				"b",
				expect.objectContaining({ reason: REASONS.itemPress }),
			);
			expect(store.selection.current).toBe("b");
			expect(store.popup.open).toBe(false);
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.itemPress }),
			);
			expect(announced).toHaveBeenCalledExactlyOnceWith(
				expect.objectContaining({ open: false, reason: REASONS.itemPress }),
			);
		});

		it("toggles the item in a multiple select and stays open", () => {
			const { store } = setup({ multiple: true });
			open(store);
			expect(store.pressItem("a", itemClick())).toBe(true);
			expect(store.pressItem("c", itemClick())).toBe(true);
			expect(store.selection.current).toEqual(["a", "c"]);
			expect(store.pressItem("a", itemClick())).toBe(true);
			expect(store.selection.current).toEqual(["c"]);
			expect(store.popup.open).toBe(true);
		});

		it.each([["disabled"], ["readOnly"]] as const)("refuses a press while %s", (key) => {
			const { store, onValueChange } = setup({ [key]: true, defaultOpen: true });
			expect(store.pressItem("b", itemClick())).toBe(false);
			expect(onValueChange).not.toHaveBeenCalled();
			expect(store.selection.current).toBe(null);
			expect(store.popup.open).toBe(true);
		});

		it("closes but reports no change when onValueChange cancels", () => {
			const { store } = setup({
				onValueChange: (_value, details) => details.cancel(),
			});
			open(store);
			expect(store.pressItem("b", itemClick())).toBe(false);
			expect(store.selection.current).toBe(null);
			expect(store.popup.open).toBe(false);
		});
	});

	describe("inputText", () => {
		it("selects the item a text set on the hidden input names", () => {
			const { store, onValueChange } = setup();
			expect(store.inputText("B", () => null, event("change"))).toBe(true);
			expect(store.selection.current).toBe("b");
			expect(onValueChange).toHaveBeenCalledTimes(1);
		});

		it("takes the text of its own value as no change", () => {
			const { store, onValueChange } = setup({ defaultValue: "a" });
			expect(store.inputText("a", () => null, event("change"))).toBe(true);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it.each([["disabled"], ["readOnly"]] as const)("refuses a text while %s", (key) => {
			const { store } = setup({ [key]: true });
			expect(store.inputText("b", () => null, event("change"))).toBe(false);
			expect(store.selection.current).toBe(null);
		});

		it("refuses a text that names no item", () => {
			const { store } = setup();
			expect(store.inputText("z", () => null, event("change"))).toBe(false);
		});
	});

	describe("the highlight", () => {
		it("highlights an index, and tells which one is highlighted", () => {
			const { store } = setup();
			store.setActiveIndex(1);
			expect(store.activeIndex).toBe(1);
			expect(store.isActive(1)).toBe(true);
			expect(store.isActive(0)).toBe(false);
			expect(store.isActive(-1)).toBe(false);
		});

		it("keeps the highlight of a closing select when navigation clears it", () => {
			const { store } = setup();
			open(store);
			store.navigate(2, undefined, undefined);
			expect(store.activeIndex).toBe(2);
			store.popup.setOpen(false, changeDetails());
			store.navigate(null, undefined, undefined);
			expect(store.activeIndex).toBe(2);
		});

		it("clears the highlight of an open select when navigation does", () => {
			const { store } = setup();
			open(store);
			store.navigate(2, undefined, undefined);
			store.navigate(null, undefined, undefined);
			expect(store.activeIndex).toBe(null);
		});

		it("opens on an arrow on the trigger and highlights the first item once positioned", () => {
			const { store } = setup();
			store.listNavigation.triggerKeyDown(
				keyInput("ArrowDown"),
				{ trigger: element("trigger"), focusInside: true },
				event("keydown"),
			);
			flushSync();
			expect(store.popup.open).toBe(true);
			expect(store.popup.openEventType).toBe("keydown");
			store.popup.setPositionerElement(element("positioner"));
			flushSync();
			expect(store.activeIndex).toBe(0);
		});
	});

	describe("the elements its parts measure", () => {
		it("holds the trigger, the value and the list while they are attached", () => {
			const { store } = setup();
			const trigger = element("trigger");
			const value = element("value");
			const list = element("list");
			store.setTriggerElement(trigger);
			store.setValueElement(value);
			store.setListElement(list);
			expect(store.triggerElement).toBe(trigger);
			expect(store.valueElement).toBe(value);
			expect(store.listElement).toBe(list);
			store.setTriggerElement(null);
			expect(store.triggerElement).toBe(null);
		});

		it("finds an item's text element by index", () => {
			const { store, items } = setup();
			const text = element("text");
			items[1]!.store.setTextElement(text);
			expect(store.textElementAt(1)).toBe(text);
			expect(store.textElementAt(0)).toBe(null);
			expect(store.textElementAt(null)).toBe(null);
		});
	});

	describe("the scroll arrows", () => {
		it("shows the arrows its scroller's position calls for, and hides them until measured", () => {
			const { store } = setup();
			store.scrollArrows.measure(300, 100, 100);
			expect(store.scrollArrows.upVisible).toBe(true);
			expect(store.scrollArrows.downVisible).toBe(true);
			store.scrollArrows.hide();
			expect(store.scrollArrows.upVisible).toBe(false);
			expect(store.scrollArrows.downVisible).toBe(false);
		});

		it("knows arrows are rendered while one is registered", () => {
			const { store } = setup();
			const unregisterUp = store.scrollArrows.register();
			const unregisterDown = store.scrollArrows.register();
			expect(store.scrollArrows.rendered).toBe(true);
			unregisterUp();
			expect(store.scrollArrows.rendered).toBe(true);
			unregisterDown();
			unregisterDown();
			expect(store.scrollArrows.rendered).toBe(false);
		});
	});

	describe("item-aligned placement", () => {
		/** An open select whose Positioner asks to align the selected item with the trigger. */
		function aligned(initial: Partial<SelectProps> = {}) {
			const select = setup(initial);
			select.store.alignItemWithTriggerClaim.claim({}, true);
			open(select.store);
			return select;
		}

		it("aligns while the Positioner asks, the popup is mounted and it didn't fall back", () => {
			const { store } = aligned();
			expect(store.alignItemWithTriggerActive).toBe(true);
			expect(store.renderedSide("bottom")).toBe("none");
			expect(store.popup.anchoredScrollLockEnabled).toBe(true);
			store.fallBackToAnchoredPosition();
			expect(store.alignItemWithTriggerActive).toBe(false);
			expect(store.renderedSide("bottom")).toBe("bottom");
		});

		it("doesn't align an opening by touch", () => {
			const { store } = aligned();
			store.popup.setOpenMethod("touch");
			expect(store.alignItemWithTriggerActive).toBe(false);
		});

		it("locks the page scroll while aligned, also when not modal", () => {
			const { store } = aligned({ modal: false });
			expect(store.popup.anchoredScrollLockEnabled).toBe(true);
		});

		it("highlights the first item once placed, with nothing selected or highlighted", () => {
			const { store } = aligned();
			store.alignedOpened();
			expect(store.activeIndex).toBe(0);
		});

		it.each([
			["something is selected", { defaultValue: "b" }],
			["hovering doesn't highlight", { highlightItemOnHover: false }],
		] as const)("highlights no first item once placed when %s", (_name, initial) => {
			const { store } = aligned(initial);
			store.alignedOpened();
			expect(store.activeIndex).toBe(null);
		});

		it("closes when the trigger it covers takes focus", () => {
			const { store } = aligned();
			store.triggerFocused(event("focus"));
			expect(store.popup.open).toBe(false);
		});
	});

	it("mounts its items a task after the trigger takes focus, and never after it is gone", () => {
		const { store, scheduler, disconnect } = setup();
		store.triggerFocused(event("focus"));
		expect(store.forceMount).toBe(false);
		scheduler.advance(0);
		expect(store.forceMount).toBe(true);
		expect(store.portalMounted).toBe(true);

		const other = setup();
		other.store.triggerFocused(event("focus"));
		other.disconnect();
		expect(other.scheduler.pending.timeouts).toBe(0);
		disconnect();
	});

	describe("its parts' state", () => {
		it("gives the Positioner, the Popup and the Arrow its placement", () => {
			const { store } = setup({ defaultOpen: true });
			const measured = positioner(store, "top");
			expect(store.positionerState(measured)).toEqual({
				open: true,
				side: "top",
				align: "start",
				anchorHidden: false,
			});
			expect(store.popupState(measured)).toEqual({
				open: true,
				transitionStatus: store.popup.transitionStatus,
				side: "top",
				align: "start",
			});
			expect(store.arrowState(measured)).toEqual({
				open: true,
				side: "top",
				align: "start",
				uncentered: measured.arrowUncentered,
			});
		});

		it("gives the trigger the popup's side while mounted and positioned", () => {
			const { store } = setup();
			const measured = positioner(store, "top");
			const release = store.popup.positionerClaim.claim({}, measured);
			expect(store.popupSide).toBe(null);
			open(store);
			store.popup.setPositionerElement(element("positioner"));
			expect(store.popupSide).toBe("top");
			release();
		});

		it("gives the Value its value and whether it shows the placeholder", () => {
			const { store } = setup({ defaultValue: "a" });
			expect(store.valueState).toEqual({ value: "a", placeholder: false });
		});
	});

	it("stays closed when onOpenChange cancels the opening", () => {
		const { store } = setup({
			onOpenChange: (_open: boolean, details: SelectRootOpenChangeEventDetails<PlatformTypes>) =>
				details.cancel(),
		});
		open(store);
		expect(store.popup.open).toBe(false);
		expect(store.popup.mounted).toBe(false);
	});
});
