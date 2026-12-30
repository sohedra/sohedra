// MenuItemStore: an item's place, highlight, state and tab stop in its menu, whether it is
// disabled, what a Space during typing, a hover and a press do, and when a release activates it.
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { MenuItemStore } from "../../../src/components/menu/index.js";
import {
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { keyInput } from "../../kit/kit-list.js";
import { createOrderedMenu } from "../../kit/kit-menu.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

const click = event("click") as PlatformTypes["events"]["item-press"];
const RELEASE = { x: 1, y: 2, button: 0, mac: false };

function setup(
	kind?: "item" | "link" | "submenu-trigger",
	contextMenu: { itemReleased: () => boolean } | null = null,
) {
	const menu = createOrderedMenu({ defaultOpen: true });
	// The Positioner joins the menu's node to the tree, which a press closes.
	onTestFinished(menu.store.joinPopupTree("menu"));
	flushSync();
	const props = $state({ disabled: false, closeOnClick: true });
	const item = new MenuItemStore(() => props, { menu: menu.store, contextMenu, kind });
	const second = new MenuItemStore(() => ({ disabled: false, closeOnClick: true }), {
		menu: menu.store,
		contextMenu,
	});
	const element = menu.register(item.entry, "first");
	menu.register(second.entry, "second");
	return { ...menu, menuProps: menu.props, props, item, second, element };
}

describe("MenuItemStore", () => {
	it("takes its place in the menu and follows the highlight", () => {
		const { store, item, second } = setup();
		expect(item.entry.index).toBe(0);
		expect(second.entry.index).toBe(1);
		store.highlight(0);
		flushSync();
		expect(item.highlighted).toBe(true);
		expect(item.tabIndex).toBe(0);
		expect(second.tabIndex).toBe(-1);
		expect(item.state).toEqual({ disabled: false, highlighted: true });
		expect(item.linkState).toEqual({ highlighted: true });
	});

	it("ends a name being typed as its menu closes", () => {
		const { store } = setup();
		store.typeaheadKeyDown(keyInput("s"), event("keydown"));
		expect([store.activeIndex, store.typing]).toEqual([1, true]);
		store.close(createChangeEventDetails(REASONS.escapeKey, event("keydown")));
		flushSync();
		expect(store.typing).toBe(false);
	});

	it("is disabled by its own prop, a link never", () => {
		const { props, item, second } = setup();
		props.disabled = true;
		expect(item.disabled).toBe(true);
		expect(item.state.disabled).toBe(true);
		expect(second.disabled).toBe(false);
		const link = setup("link");
		link.props.disabled = true;
		expect(link.item.disabled).toBe(false);
	});

	it("follows its menu's disabled state", () => {
		const menu = createOrderedMenu({ defaultOpen: true, disabled: true });
		const item = new MenuItemStore(() => ({ disabled: false, closeOnClick: true }), {
			menu: menu.store,
			contextMenu: null,
		});
		expect(item.disabled).toBe(true);
	});

	it("keeps a Space typed during a typeahead session from pressing it", () => {
		const { store, item } = setup();
		expect(item.keyDown(" ")).toBe(false);
		store.typeaheadKeyDown(keyInput("f"), event("keydown") as never);
		expect(item.keyDown(" ")).toBe(true);
		expect(item.keyDown("Enter")).toBe(false);
	});

	it("closes the menu tree on a press with closeOnClick, and not without", () => {
		const { store, item } = setup();
		item.pressed(click);
		flushSync();
		expect(store.popup.open).toBe(false);
		expect(store.popup.openChangeReason).toBe(REASONS.itemPress);
		const kept = setup();
		kept.props.closeOnClick = false;
		kept.item.pressed(click);
		flushSync();
		expect(kept.store.popup.open).toBe(true);
	});

	it("can be focused but not interacted with when disabled", () => {
		const { store, props, item } = setup();
		props.disabled = true;
		item.pressed(click);
		flushSync();
		expect(store.popup.open).toBe(true);
	});

	it("does not close or activate items when controlled open", () => {
		const { store, menuProps, item } = setup();
		menuProps.open = true;
		menuProps.disabled = true;
		flushSync();
		expect(item.disabled).toBe(true);
		item.pressed(click);
		flushSync();
		expect(store.popup.open).toBe(true);
	});

	it("focuses a disabled item on drag release without activating it", () => {
		const { store, props, item } = setup();
		props.disabled = true;
		store.pressGesture.allow();
		// The release still focuses and clicks the item, whose press then does nothing.
		expect(item.released(RELEASE)).toBe(true);
		item.pressed(click);
		flushSync();
		expect(store.popup.open).toBe(true);
	});

	it("tells its menu a hover, which closes the menu's other submenus", () => {
		const { store, item, element } = setup();
		const hovered = vi.spyOn(store, "itemHovered");
		item.hovered(element);
		expect(hovered).toHaveBeenCalledExactlyOnceWith(element);
	});

	it("activates on a release only once the press gesture allows it", () => {
		const { store, item } = setup();
		expect(item.released(RELEASE)).toBe(false);
		store.pressGesture.allow();
		expect(item.released(RELEASE)).toBe(true);
	});

	it("never activates a submenu trigger on a release", () => {
		const { store, item } = setup("submenu-trigger");
		store.pressGesture.allow();
		expect(item.released(RELEASE)).toBe(false);
	});

	it("asks its context menu first, whose opening release doesn't activate", () => {
		const itemReleased = vi.fn(() => false);
		const { store, item } = setup("item", { itemReleased });
		store.pressGesture.allow();
		expect(item.released(RELEASE)).toBe(false);
		expect(itemReleased).toHaveBeenCalledExactlyOnceWith(RELEASE);
		itemReleased.mockReturnValue(true);
		expect(item.released(RELEASE)).toBe(true);
	});
});
