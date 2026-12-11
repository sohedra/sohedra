// MenuTriggerStore: whether a trigger is disabled and opens on hover inside and outside a
// menubar, which press acts, its state, and the release that ends a press.
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { MenuTriggerStore } from "../../../src/components/menu/index.js";
import { OrderedItems } from "../../../src/foundation/collection/index.js";
import { type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { createMenu } from "../../kit/kit-menu.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const mouseUp = event("mouseup");
/** A release away from the trigger, its popup and its menu tree. */
const away = { insideTriggerOrPopup: false, withinTriggerBounds: false, rootOwnerId: null };

function menubar() {
	const state = $state({ disabled: false, hasSubmenuOpen: false, highlightsOnHover: false });
	return {
		state,
		view: {
			get disabled() {
				return state.disabled;
			},
			get hasSubmenuOpen() {
				return state.hasSubmenuOpen;
			},
			roving: {
				collection: new OrderedItems<PlatformTypes>({ order: createFakePlatform().order }),
				highlightsOnHover: () => state.highlightsOnHover,
			},
		},
	};
}

function setup(bar: ReturnType<typeof menubar> | null = null) {
	const menu = createMenu();
	const props = $state({
		id: "trigger",
		disabled: false,
		openOnHover: undefined as boolean | undefined,
		delay: 100,
	});
	const store = new MenuTriggerStore(() => props, {
		menu: () => menu.store,
		menubar: bar?.view ?? null,
	});
	const trigger = element("trigger");
	return { menu, props, store, trigger };
}

/** Opens `menu` from the trigger `id` for `reason`. */
function openFrom(
	menu: ReturnType<typeof createMenu>,
	trigger: Element,
	reason: typeof REASONS.triggerPress | typeof REASONS.triggerHover = REASONS.triggerPress,
) {
	menu.store.popup.registerTrigger("trigger", trigger, {
		payload: undefined,
		disabled: false,
		openOnHover: false,
		delay: 0,
		closeDelay: 0,
		treeLocation: { tree: null, parentNodeId: null },
	});
	menu.store.popup.setOpen(true, changeDetails(reason, "click", trigger));
	flushSync();
}

describe("MenuTriggerStore", () => {
	it("is disabled by its own prop or its menu's, and opens on hover only when asked", () => {
		const { menu, props, store } = setup();
		expect(store.rovingEntry).toBeNull();
		expect(store.disabled).toBe(false);
		expect(store.hoverOpens).toBe(false);
		props.openOnHover = true;
		expect(store.hoverOpens).toBe(true);
		expect(store.restMs).toBe(100);
		menu.props.disabled = true;
		expect(store.disabled).toBe(true);
		expect(store.hoverOpens).toBe(false);
		expect(store.state).toEqual({ disabled: true, open: false });
	});

	it("in a menubar, is its roving item and follows the menubar's open menu", () => {
		const bar = menubar();
		const { store } = setup(bar);
		expect(store.rovingEntry).not.toBeNull();
		expect(store.restMs).toBe(0);
		expect(store.hoverOpens).toBe(false);
		expect(store.focusOpens).toBe(false);
		bar.state.hasSubmenuOpen = true;
		expect(store.hoverOpens).toBe(true);
		expect(store.focusOpens).toBe(true);
		bar.state.disabled = true;
		expect(store.disabled).toBe(true);
		expect(store.focusOpens).toBe(false);
	});

	it("focuses on hover only in a menubar that highlights on hover", () => {
		expect(setup().store.hoverFocuses()).toBe(false);
		const bar = menubar();
		const { store } = setup(bar);
		expect(store.hoverFocuses()).toBe(false);
		bar.state.highlightsOnHover = true;
		expect(store.hoverFocuses()).toBe(true);
	});

	it("knows whether its menu is open and mounted for it", () => {
		const { menu, store, trigger } = setup();
		expect(store.openedByThis).toBe(false);
		openFrom(menu, trigger);
		expect(store.openedByThis).toBe(true);
		expect(store.mountedByThis).toBe(true);
		expect(store.state.open).toBe(true);
		expect(store.awaitsRelease).toBe(false);
	});

	it("awaits a release only while a hover opened its menu", () => {
		const { menu, store, trigger } = setup();
		openFrom(menu, trigger, REASONS.triggerHover);
		expect(store.awaitsRelease).toBe(true);
	});

	it("acts on mousedown, and in a menubar closes its open menu on click instead", () => {
		const { menu, store, trigger } = setup();
		expect(store.pressEvent()).toBe("mousedown");
		expect(store.ignoresClick()).toBe(false);
		openFrom(menu, trigger);
		expect(store.pressEvent()).toBe("mousedown");
		const bar = setup(menubar());
		expect(bar.store.pressEvent()).toBe("mousedown");
		expect(bar.store.ignoresClick()).toBe(true);
		openFrom(bar.menu, bar.trigger);
		expect(bar.store.pressEvent()).toBe("click");
		expect(bar.store.ignoresClick()).toBe(false);
	});

	it("asks its menu what a press on it opens", () => {
		const { menu, store, trigger } = setup();
		const pressOpen = vi.spyOn(menu.store, "pressOpen");
		store.pressOpen(trigger);
		expect(pressOpen).toHaveBeenLastCalledWith(false);
		openFrom(menu, trigger);
		store.pressOpen(trigger);
		expect(pressOpen).toHaveBeenLastCalledWith(true);
	});

	it("should not open the menu when clicked", () => {
		const { menu, props, store, trigger } = setup();
		props.disabled = true;
		expect(store.pressOpen(trigger)).toBe(false);
		openFrom(menu, trigger);
		expect(store.pressOpen(trigger)).toBe(true);
	});

	it("starts the press gesture on a closed menu, and cancels the opening on a release outside", () => {
		const { menu, store, trigger } = setup();
		// The Positioner joins the menu's node to the tree, which a canceled opening closes.
		onTestFinished(menu.store.joinPopupTree("menu"));
		expect(store.pressBegan()).toBe(true);
		openFrom(menu, trigger);
		store.released({ ...away, insideTriggerOrPopup: true }, mouseUp);
		flushSync();
		expect(menu.store.popup.open).toBe(true);
		expect(store.pressBegan()).toBe(false);
		store.released({ ...away, rootOwnerId: "menu" }, mouseUp);
		flushSync();
		expect(menu.store.popup.open).toBe(true);
		store.released(away, mouseUp);
		flushSync();
		expect(menu.store.popup.open).toBe(false);
		expect(menu.store.popup.openChangeReason).toBe(REASONS.cancelOpen);
	});
});
