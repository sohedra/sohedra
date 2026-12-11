// Menu's pure decisions: what a press on a trigger asks for, how a menu first appears, what a
// menu's parent implies for it (a submenu, a menubar's menu, a context menu's), and what the
// menubar a trigger sits in implies for the trigger.

import type {
	InteractionEventType,
	PlatformTypes,
	InstantType,
} from "../../foundation/kernel/index.js";
import { REASONS } from "../../foundation/kernel/kernel-reasons.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type {
	MenuParentInput,
	MenuRootChangeEventReason,
	MenuParentRules,
	MenuTriggerInput,
	MenuTriggerRules,
	MenuFilterSubmenuOpenChange,
} from "./menu-types.js";

/** A click this soon after a hover opened a top-level menu keeps it open. */
export const MENU_PATIENT_CLICK_THRESHOLD = 500;

/** How long the pointer rests on a trigger before hovering opens its menu, by default. */
export const MENU_OPEN_DELAY = 100;

/**
 * The open state a press on a trigger asks for: open, unless it is the open menu's own trigger;
 * a hover-opened top-level menu within the patient threshold (`stickIfOpen`) stays open, unless a
 * press opened it.
 */
export function menuPressOpen(
	openedByThisTrigger: boolean,
	openEventType: InteractionEventType | undefined,
	stickIfOpen: boolean,
): boolean {
	if (!openedByThisTrigger) {
		return true;
	}
	if (openEventType !== undefined && stickIfOpen) {
		return openEventType !== "click" && openEventType !== "mousedown";
	}
	return false;
}

/**
 * How a menu open when it is created first appears. A submenu open at mount animates in only
 * while its parent plays its own enter transition, and then mirrors the parent's instant type, so
 * `[data-instant]` skips both transitions or neither. Content open at page load never animates.
 */
export function menuInitialReveal(
	open: boolean | undefined,
	parent: {
		readonly transitionStatus: TransitionStatus;
		readonly instantType: InstantType;
	} | null,
): { animateInitialOpen: boolean; instantType: InstantType } {
	const animateInitialOpen = Boolean(open) && parent?.transitionStatus === "starting";
	return {
		animateInitialOpen,
		instantType: animateInitialOpen ? parent?.instantType : undefined,
	};
}

const ROOT_REASONS: readonly MenuRootChangeEventReason[] = [
	REASONS.triggerHover,
	REASONS.triggerFocus,
	REASONS.triggerPress,
	REASONS.outsidePress,
	REASONS.focusOut,
	REASONS.listNavigation,
	REASONS.escapeKey,
	REASONS.itemPress,
	REASONS.closePress,
	REASONS.siblingOpen,
	REASONS.cancelOpen,
	REASONS.imperativeAction,
	REASONS.none,
];

/**
 * Why a submenu closes as its parent closes: the parent's reason, or a sibling opening for a
 * reason a menu doesn't have (one a platform adds).
 */
export function menuParentCloseReason(reason: string | null): MenuRootChangeEventReason {
	return ROOT_REASONS.find((known) => known === reason) ?? REASONS.siblingOpen;
}

// The open changes inside a menubar that skip transitions: moving between its menus.
const GROUP_REASONS: readonly string[] = [
	REASONS.triggerFocus,
	REASONS.focusOut,
	REASONS.triggerHover,
	REASONS.listNavigation,
	REASONS.siblingOpen,
];

/**
 * What a menu's parent implies: a top-level menu, a submenu, a menubar's menu, or a context
 * menu's own menu, which opens at the pointer.
 */
export function menuParentRules<T extends PlatformTypes>(
	facts: MenuParentInput<T>,
): MenuParentRules<T> {
	const { type, menubar } = facts;
	const topLevel = type === undefined;
	const submenu = type === "menu";
	const atPointer = type === "context-menu";
	const inMenubar = menubar !== null;
	return {
		topLevel,
		submenu,
		atPointer,
		takesFocus: !submenu,
		focusModal: atPointer,
		hoverEnabled: !atPointer && !inMenubar,
		openOnArrowKeyDown: !atPointer,
		closeOnTab: atPointer,
		fixedPosition: facts.inContextMenu,
		menubar,
		menubarModal: menubar?.modal ?? false,
		disabledByMenubar: menubar?.disabled ?? false,
		parentOrientation: menubar ? menubar.orientation : facts.parentMenuOrientation,
		defaultSide: submenu || menubar?.orientation === "vertical" ? "inline-end" : "bottom",
		defaultAlign: submenu || atPointer || inMenubar ? "start" : "center",
		modal: (given) => (topLevel || atPointer) && (given ?? true),
		returnsFocus: (closeReason) =>
			topLevel || atPointer || (inMenubar && closeReason !== REASONS.outsidePress),
		listNested: (virtual) => inMenubar || (!virtual && submenu),
		groupsOpenChange: (reason) =>
			inMenubar && reason != null && GROUP_REASONS.indexOf(reason) !== -1,
		arrowPadding: (given) => (atPointer ? 0 : given),
		pointerOffsets: (side, align) =>
			atPointer && !side && align !== "center" ? { side: -5, align: 2 } : null,
		backdropCutout: (trigger) => (menubar ? menubar.contentElement : trigger),
	};
}

/**
 * What the menubar a Menu.Trigger sits in implies for the trigger. The trigger's own menubar
 * decides, not the menu's parent: a detached trigger in a menubar acts as one of its items before
 * it owns the menu.
 */
export function menuTriggerRules(facts: MenuTriggerInput): MenuTriggerRules {
	const menubar = facts.menubar;
	const inMenubar = menubar !== null;
	const hasSubmenuOpen = menubar?.hasSubmenuOpen ?? false;
	return {
		inMenubar,
		blockPointerEvents: !inMenubar,
		disabled: (own, menuDisabled) => own || menuDisabled || (menubar?.disabled ?? false),
		openOnHover: (given) => given ?? hasSubmenuOpen,
		hoverOpens: (openOnHover, disabled, mountedByThis) =>
			openOnHover && !disabled && (!inMenubar || (hasSubmenuOpen && !mountedByThis)),
		restMs: (delay) => (inMenubar ? 0 : delay),
		pressEvent: (openedByThis) => (inMenubar && openedByThis ? "click" : "mousedown"),
		ignoresClickAfterOpening: (openedByThis) => inMenubar && !openedByThis,
		focusOpens: (disabled) => !disabled && hasSubmenuOpen,
	};
}

/** {@link MenuFilterSubmenuOpenChange} for a change to `open` for `reason`. */
export function menuFilterSubmenuOpenChange(change: {
	readonly open: boolean;
	readonly reason: string;
	readonly keyboardClick: boolean;
}): MenuFilterSubmenuOpenChange | null {
	const { open, reason } = change;
	if (!open) {
		return reason === REASONS.escapeKey ? "escape-close" : null;
	}
	if (reason === REASONS.listNavigation) {
		return "key-open";
	}
	const press = reason === REASONS.triggerPress || reason === REASONS.itemPress;
	return press && change.keyboardClick ? "keyboard-press-open" : null;
}

/**
 * Whether a click on a filterable submenu's open trigger moves into the submenu's input: a
 * keyboard press (`pressType` `keyboard`), or the mouse press that opened it (`openChangeReason`).
 */
export function menuFilterSubmenuPressEntersInput(
	pressType: string | undefined,
	openChangeReason: string | null,
): boolean {
	return (
		pressType === "keyboard" || (pressType === "mouse" && openChangeReason === REASONS.triggerPress)
	);
}

/** Whether a menu closed for `reason` by a key, an arrow or Escape, which hands its parent the highlight. */
export function menuClosedByKey(reason: string | null): boolean {
	return reason === REASONS.listNavigation || reason === REASONS.escapeKey;
}
