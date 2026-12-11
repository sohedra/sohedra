// What a popup's focus reads of a popup beyond the popup base: its trigger guards, how it
// was opened, and whether a press is inside its tree.

import type {
	InteractionType,
	PlatformTypes,
	PlatformEvent,
	REASONS,
	PointerType,
} from "../kernel/index.js";
import type { PopupBaseView } from "../popup-base/index.js";
import type { TriggerFocusGuards } from "./focus-trigger-guards.js";

/** A popup as its focus sees it. */
export interface FocusPopupView<T extends PlatformTypes = PlatformTypes> extends PopupBaseView<T> {
	/**
	 * The guards that carry Tab between the active trigger and the portalled popup, for a kind
	 * whose trigger renders them.
	 */
	readonly guards?: TriggerFocusGuards<T> | undefined;
	/** Whether a press is inside the popup's tree, which focus moving out of it doesn't close. */
	readonly dismiss: {
		readonly insideTree: boolean;
		enterInside(): void;
		leaveInside(): void;
		/** Whether focus moving to `target` stays in the popup's tree, which keeps it open. */
		focusStaysInTree(target: T["element"] | null): boolean;
	};
	/** The active trigger element, while the popup is mounted. */
	readonly activeTriggerElement: T["element"] | null;
	/** Records how the popup is being opened, before the open change. */
	setOpenMethod(method: InteractionType | null): void;
}

/** What opening on focus reads of the popup it opens and closes. */
export type FocusOpenView<T extends PlatformTypes = PlatformTypes> = Pick<
	FocusPopupView<T>,
	"open" | "anchorElement" | "platform" | "setOpen"
>;

/** A trigger's focus props. Read when focus arrives, so they may change freely. */
export interface FocusOpeningProps {
	/** Waits this long after focus before opening, in ms. */
	readonly delay?: number | undefined;
}

/** What a trigger's focus opening is given once. */
export interface FocusOpeningDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup it opens and closes: a function, since a handle can give the trigger another. */
	readonly popup: () => FocusOpenView<T>;
}

/** What the platform knows about focus arriving on a trigger. */
export interface FocusOpenTarget<T extends PlatformTypes = PlatformTypes> {
	/** The trigger element that received focus. */
	readonly trigger: T["element"];
	/**
	 * Whether the focus should show the popup: focus-visible (keyboard) focus, or on platforms that
	 * can't tell, a keyboard modality or a typeable target.
	 */
	readonly visible: boolean;
	/** Whether focus came from another enabled trigger of the popup. */
	readonly fromOtherTrigger: boolean;
}

/** Where focus went after leaving a trigger, measured once it settled. */
export interface FocusOpenBlur {
	/** Focus left the page (window blur) while the trigger kept focus. */
	readonly leftPage: boolean;
	/** Focus moved into the popup, the trigger or a focus guard bridging into the popup. */
	readonly inside: boolean;
	/** Focus moved to another enabled trigger, whose focus handles the open state. */
	readonly intoTrigger: boolean;
}

export type FocusEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.triggerFocus>;

/** Where a focus option points: nowhere (`false`), the default target (`true`) or an element. */
export type FocusChoice<E> = boolean | E;

/** What the platform read of the event that closed a popup. */
export interface ClosingEvent {
	/** The event's kind: a key, a focus move, a pointer, a touch, a mouse event, or another. */
	readonly kind: "keyboard" | "focus" | "pointer" | "touch" | "mouse" | "other";
	/** A pointer event's pointer type. */
	readonly pointerType?: PointerType;
	/** A pointer event no pointer made: a screen reader's or the keyboard's synthesised press. */
	readonly virtualClick?: boolean;
	/** A mouse event's click count: 0 when the keyboard made the click. */
	readonly clickCount?: number;
	/** The input the user last used while the popup was open. */
	readonly lastInteractionType: InteractionType;
}

/** What the platform read of an open change, for whether the close returns focus. */
export interface FocusReturnChange {
	/** Whether a close already moves focus itself (a guard took it, focus moved out). */
	readonly suppressed: boolean;
	readonly reason: string;
	/** The change's trigger is a focus guard. */
	readonly fromFocusGuard: boolean;
	/** The change's event is the pointer leaving (`mouseleave`). */
	readonly pointerLeft: boolean;
	/** The popup closed as a popup nested in it was pressed outside. */
	readonly nested: boolean;
	/** A screen reader or the keyboard made the press. */
	readonly virtualPress: boolean;
	/** Whether focusing can keep the page from scrolling; read only for an outside press. */
	readonly preventScrollSupported: () => boolean;
}

/** Where focus is when a popup returns it. */
export interface FocusPlace {
	/** Focus is on the document's body (lost). */
	readonly onBody: boolean;
	/** Focus is inside the popup (or its tree). */
	readonly inside: boolean;
}
