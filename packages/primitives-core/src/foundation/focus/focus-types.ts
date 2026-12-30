// What a popup's focus reads of a popup beyond the popup base: its trigger guards, how it
// was opened, and whether a press is inside its tree.

import type {
	InteractionType,
	Platform,
	PlatformTypes,
	PlatformEvent,
	REASONS,
	PointerType,
	OpenChangeDetails,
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
	"open" | "anchorElement" | "positionerElement" | "setOpen"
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
	/** The platform: its scheduler times the opening, its focus record says where focus is. */
	readonly platform: Pick<Platform<T>, "scheduler" | "focus">;
}

/** What the platform knows about focus arriving on a trigger. */
export interface FocusOpenTarget<T extends PlatformTypes = PlatformTypes> {
	/** The trigger element that received focus. */
	readonly trigger: T["element"];
	/** Whether focus came from another enabled trigger of the popup. */
	readonly fromOtherTrigger: boolean;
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

/** What the store of a popup's focus reads of it, on a platform whose popup renders no guards. */
export interface PopupFocusView<T extends PlatformTypes = PlatformTypes> extends FocusPopupView<T> {
	readonly popupElement: T["element"] | null;
	/** Whether the popup manages no focus: unmounted, or opened by a hover. */
	readonly focusManagerDisabled: boolean;
	/** Whether the popup traps focus. */
	readonly focusManagerModal: boolean;
	/** Whether focus leaving the popup closes it. */
	readonly closeOnFocusOut: boolean;
	/** How the popup was opened: `null` for an open from code. */
	readonly openMethod: InteractionType | null;
	/** The Popup's initial focus: its prop when given, else the kind's default. */
	resolveInitialFocus<Target>(initialFocus: Target | undefined): unknown;
}

/** The Popup part's focus props, live. */
export interface PopupFocusProps {
	/** Where focus goes as the popup opens: an element, whether at all, or a function of the input. */
	readonly initialFocus: unknown;
	/** Where focus goes as the popup closes. */
	readonly finalFocus: unknown;
	/**
	 * Whether focus goes to `finalFocus` although it has moved on: by default for anything but a boolean. A
	 * component says no for an element of its own choice.
	 */
	readonly explicitFinalFocus?: boolean | undefined;
}

/** What only the platform knows of the elements focus moves between. */
export interface PopupFocusFacts<T extends PlatformTypes = PlatformTypes> {
	/** The first element inside `container` that takes focus, if any. */
	firstStop(container: T["element"]): T["element"] | null | Promise<T["element"] | null>;
	/** `value` as an element, or `null` for any other value. */
	elementOf(value: unknown): T["element"] | null;
	/** Whether `element` is still in the app. */
	isAttached(element: T["element"]): boolean;
	/** The input an open change's event came from. */
	inputOf(details: OpenChangeDetails<T>): InteractionType;
	/** Calls `run` once the opening popup's elements take focus; returns the cancellation. */
	whenShown(run: () => void): () => void;
	/** Calls `run` once what took the focus from the popup is answered: at once if it isn't given. */
	whenLeft?(run: () => void): void;
	/** Calls `run` once the closing popup no longer keeps focus from the rest of the app. */
	whenHidden(run: () => void): void;
}

/** What a popup's focus is given once. */
export interface PopupFocusDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup whose focus it is. */
	readonly popup: PopupFocusView<T>;
	/** The platform: it moves focus and says where it is. */
	readonly platform: Pick<Platform<T>, "focus" | "tree" | "events">;
	/** What the platform knows of the elements focus moves between. */
	readonly facts: PopupFocusFacts<T>;
}

/** Where the element with focus is, as its popup sees it. */
export type FocusedPlace = "popup" | "trigger" | "elsewhere";
