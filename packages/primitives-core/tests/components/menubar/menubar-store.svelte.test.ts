// MenubarStore: its defaults, whether a menu is open (moving between menus keeps it open), the
// roving focus its triggers move in, and a menu that follows it as its parent.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { MenubarStore, type MenubarStoreProps } from "../../../src/components/menubar/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { createMenu } from "../../kit/kit-menu.svelte.js";

type MutableProps = {
	-readonly [K in keyof MenubarStoreProps]: MenubarStoreProps[K];
};

function setup(initial: Partial<MutableProps> = {}) {
	const props = $state<MutableProps>({
		id: "menubar",
		modal: undefined,
		disabled: undefined,
		orientation: undefined,
		loopFocus: undefined,
		...initial,
	});
	const platform = createFakePlatform();
	const store = new MenubarStore(() => props, {
		scheduler: platform.scheduler,
		order: platform.order,
		rtl: () => false,
	});
	root(() => store.connect());
	flushSync();
	return { store, props, platform };
}

describe("MenubarStore", () => {
	it("applies the defaults", () => {
		const { store } = setup();
		expect(store.state).toEqual({
			orientation: "horizontal",
			modal: true,
			hasSubmenuOpen: false,
		});
		expect(store.disabled).toBe(false);
		expect(store.rootId).toBe("menubar");
		expect(store.roving.orientation).toBe("horizontal");
	});

	it("follows its props", () => {
		const { store, props } = setup();
		props.orientation = "vertical";
		props.modal = false;
		props.disabled = true;
		props.id = "custom";
		flushSync();
		expect(store.state).toEqual({
			orientation: "vertical",
			modal: false,
			hasSubmenuOpen: false,
		});
		expect(store.disabled).toBe(true);
		expect(store.rootId).toBe("custom");
		expect(store.roving.orientation).toBe("vertical");
	});

	it("has a menu open from its opening until a close that doesn't move to another menu", () => {
		const { store } = setup();
		const file = {};
		store.menuOpenChanged(file, true, REASONS.triggerPress);
		expect(store.hasSubmenuOpen).toBe(true);
		// Moving to a neighbour: the previous menu closes as the next one opens.
		store.menuOpenChanged(file, false, REASONS.siblingOpen);
		store.menuOpenChanged(file, false, REASONS.listNavigation);
		expect(store.hasSubmenuOpen).toBe(true);
		store.menuOpenChanged(file, false, REASONS.escapeKey);
		expect(store.state.hasSubmenuOpen).toBe(false);
	});

	it("keeps a menu open while another one is, whatever closed the first", () => {
		const { store } = setup();
		const file = {};
		const edit = {};
		store.menuOpenChanged(file, true, REASONS.triggerPress);
		store.menuOpenChanged(edit, true, REASONS.triggerFocus);
		// The previous menu's close lands after the next one opened.
		store.menuOpenChanged(file, false, REASONS.focusOut);
		expect(store.hasSubmenuOpen).toBe(true);
		store.menuOpenChanged(edit, false, REASONS.outsidePress);
		expect(store.hasSubmenuOpen).toBe(false);
	});

	it("forgets an open menu that unmounts", () => {
		const { store } = setup();
		const removed = {};
		const edit = {};
		store.menuOpenChanged(removed, true, REASONS.triggerPress);
		store.forget(removed);
		expect(store.hasSubmenuOpen).toBe(false);
		// The next menu's ordinary close ends the menubar's open state.
		store.menuOpenChanged(removed, true, REASONS.triggerPress);
		store.forget(removed);
		store.menuOpenChanged(edit, true, REASONS.triggerPress);
		store.menuOpenChanged(edit, false, REASONS.escapeKey);
		expect(store.hasSubmenuOpen).toBe(false);
	});

	it("keeps a forgotten menu's siblings open", () => {
		const { store } = setup();
		const removed = {};
		const edit = {};
		store.menuOpenChanged(removed, true, REASONS.triggerPress);
		store.menuOpenChanged(edit, true, REASONS.triggerHover);
		store.forget(removed);
		expect(store.hasSubmenuOpen).toBe(true);
		// A closed menu that unmounts changes nothing.
		store.forget({});
		expect(store.hasSubmenuOpen).toBe(true);
	});

	it("clears a handover close that no menu takes over once the task ends", () => {
		const { store, platform } = setup();
		const file = {};
		store.menuOpenChanged(file, true, REASONS.triggerPress);
		// An arrow at the end of a menubar that doesn't loop: nothing opens next.
		store.menuOpenChanged(file, false, REASONS.listNavigation);
		expect(store.hasSubmenuOpen).toBe(true);
		platform.scheduler.advance(0);
		expect(store.hasSubmenuOpen).toBe(false);
	});

	it("keeps a handover close open when the next menu opens in the same task", () => {
		const { store, platform } = setup();
		const file = {};
		const edit = {};
		store.menuOpenChanged(file, true, REASONS.triggerPress);
		store.menuOpenChanged(file, false, REASONS.listNavigation);
		store.menuOpenChanged(edit, true, REASONS.triggerFocus);
		platform.scheduler.advance(0);
		expect(store.hasSubmenuOpen).toBe(true);
		store.menuOpenChanged(edit, false, REASONS.siblingOpen);
		platform.scheduler.advance(0);
		expect(store.hasSubmenuOpen).toBe(false);
	});

	it("highlights a trigger under the pointer only while a menu is open", () => {
		const { store } = setup();
		expect(store.roving.highlightsOnHover(1, false)).toBe(false);
		store.menuOpenChanged({}, true, REASONS.triggerPress);
		expect(store.roving.highlightsOnHover(1, false)).toBe(true);
		expect(store.roving.highlightsOnHover(1, true)).toBe(false);
	});

	it("is the parent its menus share their tree events, press gesture and root owner id with", () => {
		const { store, platform } = setup();
		const { store: menu, props } = createMenu(
			{},
			{ parent: { type: "menubar", menubar: store }, platform },
		);
		expect(menu.rootId).toBe("menubar");
		expect(menu.tree).toBe(store.tree);
		expect(menu.pressGesture).toBe(store.pressGesture);
		// A menubar's menu isn't modal itself; the menubar's modality renders its backdrop.
		expect(menu.modal).toBe(false);
		expect(menu.parentRules.menubarModal).toBe(true);
		// The menubar learns when the menu opens and closes, even through a bound `open`.
		props.open = true;
		flushSync();
		expect(store.hasSubmenuOpen).toBe(true);
		props.open = false;
		flushSync();
		expect(store.hasSubmenuOpen).toBe(false);
	});
});
