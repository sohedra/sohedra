// Menu's pure decisions: what a press on a trigger asks for, how a menu first appears, what a
// menu's parent implies for it (a submenu, a menubar's menu, a context menu's), and what the
// menubar a trigger sits in implies for the trigger.

import type {
	InteractionEventType,
	PlatformTypes,
	InstantType,
} from "../../foundation/kernel/index.js";
import { REASONS } from "../../foundation/kernel/kernel-reasons.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type {
	MenubarParentFacts,
	MenuParentFacts,
	MenuRootChangeEventReason,
	MenuRootOrientation,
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

/** What a menu's parent implies for its interactions and positioning ({@link menuParentRules}). */
export interface MenuParentRules<T extends PlatformTypes = PlatformTypes> {
	/** A top-level menu: it has no parent. */
	readonly topLevel: boolean;
	/** A submenu: its parent is another menu. */
	readonly submenu: boolean;
	/** A context menu's own menu, opened at the pointer. */
	readonly atPointer: boolean;
	/** Whether the menu takes focus when it opens (a submenu's comes from list navigation). */
	readonly takesFocus: boolean;
	/** Whether focus is trapped in the popup (a context menu has no trigger to tab back to). */
	readonly focusModal: boolean;
	/**
	 * Whether hovering the popup keeps a hover-opened menu open: a context menu never hover-opens,
	 * and a menubar's menus switch by hovering their triggers instead.
	 */
	readonly hoverEnabled: boolean;
	/** Whether an arrow key on the trigger opens the menu (a context menu has no such trigger). */
	readonly openOnArrowKeyDown: boolean;
	/** Whether Tab closes the menu as Shift+Tab does: a context menu's focus trap would hold it. */
	readonly closeOnTab: boolean;
	/** Whether the popup is positioned `fixed`: every menu inside a context menu. */
	readonly fixedPosition: boolean;
	/** The menubar the menu belongs to, or `null`. */
	readonly menubar: MenubarParentFacts<T> | null;
	/** Whether the menu belongs to a modal menubar: it locks the scroll and renders the backdrop. */
	readonly menubarModal: boolean;
	/** Whether the menubar disables the menu. */
	readonly disabledByMenubar: boolean;
	/** The orientation of the list around the menu: the menubar's, or the parent menu's. */
	readonly parentOrientation: MenuRootOrientation | undefined;
	/** The side when none is given: beside a submenu's trigger or a vertical menubar, else below. */
	readonly defaultSide: Side;
	/** The alignment when none is given: a submenu, a menubar's menu and one at the pointer start. */
	readonly defaultAlign: Align;
	/**
	 * Whether the menu is modal: a top-level menu or a context menu's, `true` unless `modal` says.
	 * A menubar's menus follow the menubar instead ({@link menubarModal}).
	 */
	modal(given: boolean | undefined): boolean;
	/**
	 * Whether the menu returns focus when it closes, whatever its trigger: a top-level or context
	 * menu always, a menubar's unless an outside press closed it.
	 */
	returnsFocus(closeReason: string | null): boolean;
	/**
	 * Whether list navigation treats the menu as nested (the cross-axis close key hands back to the
	 * parent): a menubar's menu always, a submenu unless it navigates virtually.
	 */
	listNested(virtual: boolean): boolean;
	/** Whether an open change skips transitions as one of a group: moving between a menubar's menus. */
	groupsOpenChange(reason: string | null | undefined): boolean;
	/** The arrow padding: always `0` at the pointer, else the given one. */
	arrowPadding(given: number | undefined): number | undefined;
	/**
	 * The default offsets at the pointer, which start the popup just off it, unless a side or a
	 * centered alignment is asked. `null` when the given offsets (or none) apply.
	 */
	pointerOffsets(side: Side | undefined, align: Align): { side: number; align: number } | null;
	/**
	 * The element cut out of the internal backdrop, so it stays pressable: a menubar's menu cuts
	 * out the whole menubar, any other menu its trigger.
	 */
	backdropCutout(trigger: T["element"] | null): T["element"] | null;
}

/**
 * What a menu's parent implies: a top-level menu, a submenu, a menubar's menu, or a context
 * menu's own menu, which opens at the pointer.
 */
export function menuParentRules<T extends PlatformTypes>(
	facts: MenuParentFacts<T>,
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

/** What a trigger reads from the menubar it sits in. */
export interface MenuTriggerFacts {
	readonly menubar: {
		readonly hasSubmenuOpen: boolean;
		readonly disabled: boolean;
	} | null;
}

/** The event a mouse press on a trigger opens or closes its menu on. */
export type MenuTriggerPressEvent = "mousedown" | "click";

/** What the menubar a Menu.Trigger sits in implies for the trigger ({@link menuTriggerRules}). */
export interface MenuTriggerRules {
	/** Whether the trigger is an item of a menubar: `role="menuitem"`, no focus guards. */
	readonly inMenubar: boolean;
	/**
	 * Whether, while hover-open, only the trigger and the popup take pointer input. A menubar's
	 * other triggers must stay hoverable, so it never blocks.
	 */
	readonly blockPointerEvents: boolean;
	/** Whether the trigger ignores user interaction: its own `disabled`, its menu's or menubar's. */
	disabled(own: boolean, menuDisabled: boolean): boolean;
	/** Whether hovering may open the menu: `openOnHover`, else while the menubar has one open. */
	openOnHover(given: boolean | undefined): boolean;
	/**
	 * Whether hovering the trigger opens the menu now: in a menubar only while another of its menus
	 * is open, and not when this trigger's menu is already the mounted one.
	 */
	hoverOpens(openOnHover: boolean, disabled: boolean, mountedByThis: boolean): boolean;
	/** How long the pointer rests before hovering opens: none in a menubar, which switches at once. */
	restMs(delay: number): number;
	/**
	 * The event a mouse press acts on: a menubar's open trigger closes its menu on `click` (so a
	 * press can still slide onto an item), every other press on `mousedown`.
	 */
	pressEvent(openedByThis: boolean): MenuTriggerPressEvent;
	/**
	 * Whether the `click` that ends a press which opened the menu on `mousedown` is ignored: in a
	 * menubar, where `click` would close it again.
	 */
	ignoresClickAfterOpening(openedByThis: boolean): boolean;
	/** Whether focusing the trigger opens its menu: while the menubar has a menu open. */
	focusOpens(disabled: boolean): boolean;
}

/**
 * What the menubar a Menu.Trigger sits in implies for the trigger. The trigger's own menubar
 * decides, not the menu's parent: a detached trigger in a menubar acts as one of its items before
 * it owns the menu.
 */
export function menuTriggerRules(facts: MenuTriggerFacts): MenuTriggerRules {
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

/**
 * What an open change means for a filterable submenu's keyboard path: closed by Escape (focus
 * returns to the parent's highlight), opened by an arrow key, or by a press with no pointer (a
 * key's or a screen reader's, `keyboardClick`); `null` for any other change.
 */
export type MenuFilterSubmenuOpenChange = "escape-close" | "key-open" | "keyboard-press-open";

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
