// Menu's rules on plain values: what the parent a Menu.Root sits in implies (a top-level menu, a
// submenu, a menubar's menu, a context menu's own menu), what a menubar implies for a trigger, and
// what a filterable submenu's open changes and trigger presses mean for its input.

import { describe, expect, it } from "vitest";

import {
	type MenubarParentInput,
	type MenuParentInput,
	menuParentRules,
	menuTriggerRules,
} from "../../../src/components/menu/index.js";
import {
	menuClosedByKey,
	menuFilterSubmenuOpenChange,
	menuFilterSubmenuPressEntersInput,
	menuParentCloseReason,
} from "../../../src/components/menu/menu-rules.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";

function menubar(overrides: Partial<MenubarParentInput> = {}): MenubarParentInput {
	return {
		modal: true,
		disabled: false,
		orientation: "horizontal",
		contentElement: { id: "menubar-element" },
		...overrides,
	};
}

/** The rules for a Root under `parent`; only the parent's type and its menubar matter. */
function rulesFor(type: MenuParentInput["type"], inContextMenu = false) {
	return menuParentRules({ type, inContextMenu, menubar: null });
}

describe("menuParentRules", () => {
	it("a top-level menu owns focus without trapping it and opens from the keyboard", () => {
		const rules = rulesFor(undefined);
		expect(rules).toMatchObject({
			topLevel: true,
			submenu: false,
			atPointer: false,
			takesFocus: true,
			focusModal: false,
			hoverEnabled: true,
			openOnArrowKeyDown: true,
			closeOnTab: false,
			fixedPosition: false,
			defaultAlign: "center",
			defaultSide: "bottom",
			menubar: null,
		});
		expect(rules.returnsFocus(REASONS.outsidePress)).toBe(true);
		expect(rules.listNested(false)).toBe(false);
		expect(rules.groupsOpenChange(REASONS.triggerHover)).toBe(false);
		const trigger = { id: "trigger" };
		expect(rules.backdropCutout(trigger)).toBe(trigger);
		expect(rules.arrowPadding(7)).toBe(7);
		expect(rules.pointerOffsets(undefined, "start")).toBeNull();
		expect(rules.modal(undefined)).toBe(true);
		expect(rules.modal(false)).toBe(false);
	});

	it("a submenu aligns to the start and leaves focus to list navigation", () => {
		const rules = rulesFor("menu");
		expect(rules).toMatchObject({
			submenu: true,
			takesFocus: false,
			focusModal: false,
			hoverEnabled: true,
			defaultAlign: "start",
			defaultSide: "inline-end",
			fixedPosition: false,
		});
		// A submenu returns focus through its active trigger only.
		expect(rules.returnsFocus(null)).toBe(false);
		expect(rules.listNested(false)).toBe(true);
		expect(rules.listNested(true)).toBe(false);
		expect(rules.pointerOffsets(undefined, "start")).toBeNull();
		expect(rules.modal(true)).toBe(false);
	});

	it("a context menu's own menu opens at the pointer with a trapped focus", () => {
		const rules = rulesFor("context-menu", true);
		expect(rules).toMatchObject({
			atPointer: true,
			takesFocus: true,
			focusModal: true,
			hoverEnabled: false,
			openOnArrowKeyDown: false,
			closeOnTab: true,
			fixedPosition: true,
			defaultAlign: "start",
		});
		expect(rules.arrowPadding(7)).toBe(0);
		expect(rules.modal(undefined)).toBe(true);
		expect(rules.pointerOffsets(undefined, "start")).toEqual({
			side: -5,
			align: 2,
		});
		expect(rules.pointerOffsets("top", "start")).toBeNull();
		expect(rules.pointerOffsets(undefined, "center")).toBeNull();
	});

	it("a context menu's own list isn't nested, so its submenu close key leaves it open", () => {
		// #6391: only a menubar or a menu (without virtual focus) is a parent list.
		const rules = rulesFor("context-menu", true);
		expect(rules.listNested(false)).toBe(false);
		expect(rules.listNested(true)).toBe(false);
	});

	it.each([
		{ parent: "menu" as const, name: "a submenu" },
		{ parent: undefined, name: "a plain menu" },
	])("$name inside a context menu is only fixed", ({ parent }) => {
		const rules = rulesFor(parent, true);
		expect(rules.fixedPosition).toBe(true);
		expect(rules.atPointer).toBe(false);
		expect(rules.focusModal).toBe(false);
		expect(rules.openOnArrowKeyDown).toBe(true);
	});

	describe("a menubar's menu", () => {
		it("follows the menubar: modality, disabled state, side and alignment", () => {
			const parent = menubar({ disabled: true });
			const rules = menuParentRules({
				type: "menubar",
				inContextMenu: false,
				menubar: parent,
			});
			expect(rules).toMatchObject({
				topLevel: false,
				submenu: false,
				takesFocus: true,
				hoverEnabled: false,
				menubar: parent,
				menubarModal: true,
				disabledByMenubar: true,
				defaultAlign: "start",
				defaultSide: "bottom",
				parentOrientation: "horizontal",
			});
			// The menu itself isn't modal: the menubar's modality applies instead.
			expect(rules.modal(undefined)).toBe(false);
			expect(rules.listNested(true)).toBe(true);
			expect(rules.backdropCutout({ id: "trigger" })).toEqual({
				id: "menubar-element",
			});
		});

		it("opens beside a vertical menubar", () => {
			const rules = menuParentRules({
				type: "menubar",
				inContextMenu: false,
				menubar: menubar({ orientation: "vertical" }),
			});
			expect(rules.defaultSide).toBe("inline-end");
			expect(rules.parentOrientation).toBe("vertical");
		});

		it("skips transitions while moving between the menubar's menus", () => {
			const rules = menuParentRules({
				type: "menubar",
				inContextMenu: false,
				menubar: menubar(),
			});
			expect(rules.groupsOpenChange(REASONS.triggerFocus)).toBe(true);
			expect(rules.groupsOpenChange(REASONS.focusOut)).toBe(true);
			expect(rules.groupsOpenChange(REASONS.triggerHover)).toBe(true);
			expect(rules.groupsOpenChange(REASONS.listNavigation)).toBe(true);
			expect(rules.groupsOpenChange(REASONS.siblingOpen)).toBe(true);
			expect(rules.groupsOpenChange(REASONS.triggerPress)).toBe(false);
			expect(rules.groupsOpenChange(null)).toBe(false);
		});

		it("returns focus unless an outside press closed it", () => {
			const rules = menuParentRules({
				type: "menubar",
				inContextMenu: false,
				menubar: menubar(),
			});
			expect(rules.returnsFocus(REASONS.escapeKey)).toBe(true);
			expect(rules.returnsFocus(REASONS.outsidePress)).toBe(false);
		});

		it("answers for the parent it is given: a detached trigger moves the menu into a menubar", () => {
			const alone = rulesFor(undefined);
			expect(alone.topLevel).toBe(true);
			expect(alone.modal(undefined)).toBe(true);
			const moved = menuParentRules({
				type: "menubar",
				inContextMenu: false,
				menubar: menubar({ modal: false }),
			});
			expect(moved.topLevel).toBe(false);
			expect(moved.modal(undefined)).toBe(false);
			expect(moved.menubarModal).toBe(false);
			expect(moved.defaultAlign).toBe("start");
		});
	});
});

describe("menuTriggerRules", () => {
	it("outside a menubar: hover follows openOnHover, presses act on mousedown", () => {
		const rules = menuTriggerRules({ menubar: null });
		expect(rules.inMenubar).toBe(false);
		expect(rules.blockPointerEvents).toBe(true);
		expect(rules.openOnHover(undefined)).toBe(false);
		expect(rules.hoverOpens(true, false, true)).toBe(true);
		expect(rules.hoverOpens(true, true, false)).toBe(false);
		expect(rules.restMs(100)).toBe(100);
		expect(rules.pressEvent(true)).toBe("mousedown");
		expect(rules.ignoresClickAfterOpening(false)).toBe(false);
		expect(rules.focusOpens(false)).toBe(false);
		expect(rules.disabled(false, false)).toBe(false);
		expect(rules.disabled(false, true)).toBe(true);
	});

	it("in a menubar with no menu open: hover and focus don't open", () => {
		const rules = menuTriggerRules({
			menubar: { hasSubmenuOpen: false, disabled: false },
		});
		expect(rules.inMenubar).toBe(true);
		expect(rules.blockPointerEvents).toBe(false);
		expect(rules.openOnHover(undefined)).toBe(false);
		expect(rules.hoverOpens(true, false, false)).toBe(false);
		expect(rules.focusOpens(false)).toBe(false);
		expect(rules.restMs(100)).toBe(0);
	});

	it("in a menubar with a menu open: another trigger opens on hover and focus", () => {
		const rules = menuTriggerRules({
			menubar: { hasSubmenuOpen: true, disabled: false },
		});
		expect(rules.openOnHover(undefined)).toBe(true);
		// `openOnHover={false}` opts out.
		expect(rules.openOnHover(false)).toBe(false);
		expect(rules.hoverOpens(true, false, false)).toBe(true);
		// The trigger whose menu is already mounted doesn't reopen it.
		expect(rules.hoverOpens(true, false, true)).toBe(false);
		expect(rules.focusOpens(false)).toBe(true);
		expect(rules.focusOpens(true)).toBe(false);
	});

	it("in a menubar: an open trigger closes on click, and ignores the click that opened it", () => {
		const rules = menuTriggerRules({
			menubar: { hasSubmenuOpen: false, disabled: false },
		});
		expect(rules.pressEvent(false)).toBe("mousedown");
		expect(rules.pressEvent(true)).toBe("click");
		expect(rules.ignoresClickAfterOpening(false)).toBe(true);
		expect(rules.ignoresClickAfterOpening(true)).toBe(false);
	});

	it("disables the trigger in a disabled menubar", () => {
		const rules = menuTriggerRules({
			menubar: { hasSubmenuOpen: false, disabled: true },
		});
		expect(rules.disabled(false, false)).toBe(true);
	});

	it("answers for the menubar state it is given", () => {
		const closed = menuTriggerRules({
			menubar: { hasSubmenuOpen: false, disabled: false },
		});
		expect(closed.focusOpens(false)).toBe(false);
		const open = menuTriggerRules({
			menubar: { hasSubmenuOpen: true, disabled: false },
		});
		expect(open.focusOpens(false)).toBe(true);
	});
});

describe("menuParentCloseReason", () => {
	it("passes a menu's own reason on, and closes as a sibling opening for any other", () => {
		expect(menuParentCloseReason(REASONS.escapeKey)).toBe(REASONS.escapeKey);
		expect(menuParentCloseReason(REASONS.itemPress)).toBe(REASONS.itemPress);
		expect(menuParentCloseReason("swipe")).toBe(REASONS.siblingOpen);
		expect(menuParentCloseReason(null)).toBe(REASONS.siblingOpen);
	});
});

describe("a filterable submenu", () => {
	it("names the open changes its input answers to", () => {
		const change = (open: boolean, reason: string, keyboardClick = false) =>
			menuFilterSubmenuOpenChange({ open, reason, keyboardClick });
		expect(change(false, REASONS.escapeKey)).toBe("escape-close");
		expect(change(false, REASONS.outsidePress)).toBe(null);
		expect(change(true, REASONS.listNavigation)).toBe("key-open");
		expect(change(true, REASONS.triggerPress, true)).toBe("keyboard-press-open");
		expect(change(true, REASONS.itemPress, true)).toBe("keyboard-press-open");
		expect(change(true, REASONS.triggerPress)).toBe(null);
		expect(change(true, REASONS.triggerHover, true)).toBe(null);
	});

	it("moves a press on its open trigger into its input after a key or the press that opened it", () => {
		expect(menuFilterSubmenuPressEntersInput("keyboard", null)).toBe(true);
		expect(menuFilterSubmenuPressEntersInput("mouse", REASONS.triggerPress)).toBe(true);
		expect(menuFilterSubmenuPressEntersInput("mouse", REASONS.triggerHover)).toBe(false);
		expect(menuFilterSubmenuPressEntersInput("touch", REASONS.triggerPress)).toBe(false);
		expect(menuFilterSubmenuPressEntersInput(undefined, REASONS.triggerPress)).toBe(false);
	});

	it("hands its parent the highlight only after a close by a key", () => {
		expect(menuClosedByKey(REASONS.listNavigation)).toBe(true);
		expect(menuClosedByKey(REASONS.escapeKey)).toBe(true);
		expect(menuClosedByKey(REASONS.outsidePress)).toBe(false);
		expect(menuClosedByKey(null)).toBe(false);
	});
});
