// How each kind of popup behaves, as plain data: one row per kind, read by a platform's parts and by
// `PopupStore`, which derives the kind's answers from it. Only fixed answers go in a row; one that
// depends on live state is an answer the kind gives its popup (Popover's, while it traps focus).

import type { DismissBubbles, DismissInteractionProps, PressType } from "../dismiss/index.js";
import type { Align, CollisionAvoidance, Side } from "../position/index.js";

export interface PopupBehavior {
	/**
	 * How a press outside the popup dismisses it, for mouse and for touch input: `intentional`
	 * waits for the click, `sloppy` dismisses when the press starts.
	 */
	readonly outsidePress: PressType | { readonly mouse: PressType; readonly touch: PressType };
	/**
	 * Where focus goes when the element holding it inside the popup goes away: to the popup
	 * itself (`popup`), or back to the last tabbable element inside it (`true`). Absent for a popup
	 * that manages no focus.
	 */
	readonly restoreFocus?: true | "popup" | undefined;
	/**
	 * Where focus goes when the popup opens and its part gives no `initialFocus`: to the popup
	 * itself (`popup`), or to the popup itself only when a touch opened it, so the virtual keyboard
	 * stays closed (`popup-on-touch`). Absent, to its first tabbable element.
	 */
	readonly initialFocus?: "popup" | "popup-on-touch" | undefined;
	/**
	 * How hovering a trigger opens the popup. Absent for a popup hover never opens: its store
	 * builds no hover state.
	 */
	readonly hover?:
		| {
				/** Whether only mouse-like pointers open it. */
				readonly mouseOnly: boolean;
				/**
				 * What the open delay waits for: the pointer resting on the trigger, or entering it.
				 * `getHoverTiming` turns it into a trigger's hover options.
				 */
				readonly delay: "rest" | "enter";
				/**
				 * Whether a hover change waits for the platform's next update instead of applying at
				 * once (a menu's): a listener after the trigger's sees the popup unchanged.
				 */
				readonly batched?: true | undefined;
		  }
		| undefined;
	/**
	 * The instant type an accepted open change sets: `hover` follows `hoverOpenInstantType`, for a
	 * popup its triggers open by hovering or focusing them; `press` follows `pressOpenInstantType`,
	 * for a popup that opens on press. Absent, the kind sets its own.
	 */
	readonly instantType?: "hover" | "press" | undefined;
	/** The side of the anchor the popup is placed on by default. Absent for a popup with no anchor. */
	readonly side?: Side | undefined;
	/**
	 * The defaults of the kind's Positioner where they differ from every popup's, for the user's
	 * `align`, `collisionAvoidance` and `positionMethod` props. Absent, the shared defaults.
	 */
	readonly placement?:
		| {
				readonly align?: Align | undefined;
				readonly collisionAvoidance?: CollisionAvoidance | undefined;
				readonly positionMethod?: "absolute" | "fixed" | undefined;
		  }
		| undefined;
	/** What the Positioner does while the popup is closed (closing, or kept mounted). Absent, neither. */
	readonly positioner?:
		| {
				/** Whether it is `inert`, so a closing popup takes no focus. */
				readonly inertWhileClosed?: true | undefined;
				/** Whether it lets pointer input through, so it doesn't block the page. */
				readonly passesPointerWhileClosed?: true | undefined;
		  }
		| undefined;
	/**
	 * Which interactions a trigger of the kind wires beside its press, for a platform's shared
	 * trigger wiring: hover comes from {@link hover}; these are the others. Absent means none.
	 */
	readonly trigger?:
		| {
				/** Whether the trigger records how the popup was opened (a pointer type, or the keyboard). */
				readonly recordsOpenMethod?: true | undefined;
				/** Whether the trigger renders the focus guards that carry Tab into a portalled popup. */
				readonly focusGuards?: true | undefined;
				/** Whether keyboard focus on the trigger opens the popup. */
				readonly opensOnFocus?: true | undefined;
				/** Whether a press on the trigger may close the popup; its store's dismissal says when. */
				readonly closesOnPress?: true | undefined;
				/** Whether a press on the trigger opens the popup: the focus manager tells such triggers apart. */
				readonly opensOnPress?: true | undefined;
		  }
		| undefined;
	/**
	 * What an open popup does when its active trigger unmounts: closes (the store's `lostTrigger`
	 * hook says with which details). Absent, the popup keeps the trigger's place.
	 */
	readonly lostTrigger?: "close" | undefined;
	/**
	 * What a close that names no element (Escape, an outside press) reports as its trigger: none
	 * (`none`). Absent, the trigger the popup is open from, while it is still registered.
	 */
	readonly closeTrigger?: "none" | undefined;
	/**
	 * What an accepted opening that no trigger owns does with the payload the last trigger
	 * forwarded: drops it. Absent, keeps it.
	 */
	readonly payloadWithoutTrigger?: "drop" | undefined;
	/**
	 * What the popup does with the input that opened it once it closes: keeps it, for parts that
	 * render it through the exit and after (`kept`). Absent, forgets it.
	 */
	readonly openMethod?: "kept" | undefined;
	/**
	 * Which element is placed on the page: the popup itself (`popup`), for a popup with no
	 * Positioner (a dialog), whose element stands for the Positioner's. Absent, its Positioner.
	 */
	readonly placedBy?: "popup" | undefined;
}

/** The rows, one per kind of popup. */
export const POPUP_BEHAVIOR = {
	popover: {
		outsidePress: { mouse: "intentional", touch: "sloppy" },
		restoreFocus: "popup",
		initialFocus: "popup-on-touch",
		hover: { mouseOnly: true, delay: "rest" },
		instantType: "press",
		side: "bottom",
		positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
		trigger: { recordsOpenMethod: true, focusGuards: true, opensOnPress: true },
	},
	tooltip: {
		outsidePress: "sloppy",
		hover: { mouseOnly: true, delay: "rest" },
		instantType: "hover",
		side: "top",
		trigger: { opensOnFocus: true, closesOnPress: true },
		lostTrigger: "close",
		payloadWithoutTrigger: "drop",
	},
	previewCard: {
		outsidePress: "sloppy",
		hover: { mouseOnly: true, delay: "enter" },
		instantType: "hover",
		side: "bottom",
		positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
		trigger: { opensOnFocus: true },
		lostTrigger: "close",
		payloadWithoutTrigger: "drop",
	},
	select: {
		outsidePress: "sloppy",
		restoreFocus: true,
		instantType: "press",
		side: "bottom",
		positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
		openMethod: "kept",
	},
	menu: {
		outsidePress: "sloppy",
		restoreFocus: true,
		hover: { mouseOnly: true, delay: "rest", batched: true },
		instantType: "press",
		side: "bottom",
		positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
		trigger: { focusGuards: true, recordsOpenMethod: true, opensOnPress: true },
	},
	dialog: {
		outsidePress: { mouse: "intentional", touch: "sloppy" },
		restoreFocus: "popup",
		initialFocus: "popup-on-touch",
		trigger: { recordsOpenMethod: true, opensOnPress: true },
		placedBy: "popup",
	},
	drawer: {
		outsidePress: { mouse: "intentional", touch: "sloppy" },
		restoreFocus: "popup",
		initialFocus: "popup",
		trigger: { recordsOpenMethod: true, opensOnPress: true },
		placedBy: "popup",
	},
	combobox: {
		// The software keyboard shrinks the visual viewport: a touch outside may be a scroll.
		outsidePress: { mouse: "sloppy", touch: "intentional" },
		restoreFocus: true,
		initialFocus: "popup-on-touch",
		instantType: "press",
		side: "bottom",
		positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
	},
	navigationMenu: {
		outsidePress: "intentional",
		hover: { mouseOnly: false, delay: "rest" },
		side: "bottom",
		positioner: { inertWhileClosed: true },
		closeTrigger: "none",
	},
} as const satisfies Record<string, PopupBehavior>;

/** A kind of popup that has a row. */
export type PopupKind = keyof typeof POPUP_BEHAVIOR;

/** What a kind of popup fixes about its store. */
export interface PopupStoreKind {
	/** The component name in warnings, e.g. `Popover`. */
	readonly name: string;
	/** The kind's row of the behaviour table. */
	readonly behavior: PopupBehavior;
}

/**
 * The answers of a kind of popup that follow its live state. `PopupStore` caches each one without
 * arguments, so it is asked again when its inputs change; `dismissProps` is asked at each dismissal
 * and the others with each call. A missing one is the kind's behaviour row's.
 */
export interface PopupAnswers {
	/** Whether the Popup's focus management is off now. */
	readonly focusManagerDisabled?: (() => boolean) | undefined;
	/** Whether the Popup traps focus now. */
	readonly focusManagerModal?: (() => boolean) | undefined;
	/** Whether focus leaving the popup closes it now. */
	readonly closeOnFocusOut?: (() => boolean) | undefined;
	/** Whether the page scroll is locked now. */
	readonly anchoredScrollLockEnabled?: (() => boolean) | undefined;
	/** Whether a hovered popup stays open now. */
	readonly hoverPopupEnabled?: (() => boolean) | undefined;
	/** Whether the Positioner lets pointer input through now. */
	readonly positionerIgnoresPointer?: (() => boolean) | undefined;
	/** How long a hover close waits once the pointer leaves the popup. */
	readonly closeDelay?: (() => number) | undefined;
	/** The dismissal's answers, over the row's press type. */
	readonly dismissProps?: (() => DismissInteractionProps) | undefined;
	/**
	 * Whether Escape and outside presses inside the popup also reach its ancestors now (a
	 * submenu's `closeParentOnEsc`). The row's: Escape stops, outside presses bubble.
	 */
	readonly dismissBubbles?: (() => DismissBubbles) | undefined;
	/** Whether an enabled trigger with `openOnHover` opens the popup on hover now. */
	readonly triggerHoverEnabled?: ((openOnHover: boolean) => boolean) | undefined;
	/** Whether the trigger with `triggerId` renders the focus guards now. */
	readonly hasTriggerFocusGuards?: ((triggerId: string | undefined) => boolean) | undefined;
	/**
	 * Whether the popup is hidden now whatever its open state (a disabled tooltip): it unmounts, and
	 * shows again once this turns false while it is still open.
	 */
	readonly disabled?: (() => boolean) | undefined;
}

/**
 * The answers a kind's row gives where the kind gives none, for `popup`: what `PopupStore` falls
 * back to.
 */
export function createRowAnswers(
	behavior: PopupBehavior,
	popup: { readonly open: boolean; readonly mounted: boolean },
): Required<Omit<PopupAnswers, "dismissProps">> {
	const hover = behavior.hover !== undefined;
	return {
		focusManagerDisabled: () => !behavior.restoreFocus || !popup.mounted,
		focusManagerModal: () => false,
		closeOnFocusOut: () => true,
		anchoredScrollLockEnabled: () => false,
		hoverPopupEnabled: () => hover,
		positionerIgnoresPointer: () =>
			!popup.open && behavior.positioner?.passesPointerWhileClosed === true,
		closeDelay: () => 0,
		dismissBubbles: () => undefined,
		triggerHoverEnabled: () => hover,
		hasTriggerFocusGuards: () => behavior.trigger?.focusGuards === true,
		disabled: () => false,
	};
}
