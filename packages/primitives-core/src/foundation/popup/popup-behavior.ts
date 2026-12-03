// How each kind of popup behaves, as plain data: one row per kind, read by a platform's parts and by
// `PopupStore`, which derives the kind's answers from it. Only fixed answers go in a row; one that
// depends on live state is a `$derived` in the kind's store (Popover's, while it traps focus).

import type { PressType } from "../dismiss/index.js";
import type { Side } from "../position/index.js";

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
		  }
		| undefined;
	/**
	 * The instant type an accepted open change sets: `hover` follows `hoverOpenInstantType`, for a
	 * popup its triggers open by hovering or focusing them. Absent, the kind sets its own.
	 */
	readonly instantType?: "hover" | undefined;
	/** The side of the anchor the popup is placed on by default. Absent for a popup with no anchor. */
	readonly side?: Side | undefined;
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
}

/** The rows, one per kind of popup. */
export const POPUP_BEHAVIOR = {
	popover: {
		outsidePress: { mouse: "intentional", touch: "sloppy" },
		restoreFocus: "popup",
		initialFocus: "popup-on-touch",
		hover: { mouseOnly: true, delay: "rest" },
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
	},
	previewCard: {
		outsidePress: "sloppy",
		hover: { mouseOnly: true, delay: "enter" },
		instantType: "hover",
		side: "bottom",
		positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
		trigger: { opensOnFocus: true },
		lostTrigger: "close",
	},
	select: {
		outsidePress: "sloppy",
		restoreFocus: true,
		side: "bottom",
		positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
	},
	dialog: {
		outsidePress: { mouse: "intentional", touch: "sloppy" },
		restoreFocus: "popup",
		initialFocus: "popup-on-touch",
		trigger: { recordsOpenMethod: true, opensOnPress: true },
	},
	drawer: {
		outsidePress: { mouse: "intentional", touch: "sloppy" },
		restoreFocus: "popup",
		initialFocus: "popup",
		trigger: { recordsOpenMethod: true, opensOnPress: true },
	},
	navigationMenu: {
		outsidePress: "intentional",
		hover: { mouseOnly: false, delay: "rest" },
		side: "bottom",
		positioner: { inertWhileClosed: true },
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
