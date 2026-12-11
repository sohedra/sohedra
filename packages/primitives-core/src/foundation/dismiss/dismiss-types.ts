// What dismissal reads of a popup beyond the popup base: its bubbling answers and its
// own dismissal.

import type {
	Platform,
	PlatformTypes,
	TreeService,
	REASONS,
	ChangeEventDetails,
	PlatformEvent,
	InteractionEventType,
} from "../kernel/index.js";
import type { BubbleAnswers, PopupBaseView } from "../popup-base/index.js";
import type { Dismissal } from "./dismiss-dismissal.svelte.js";

/** A popup as dismissal sees it. */
export interface DismissPopupView<
	T extends PlatformTypes = PlatformTypes,
> extends PopupBaseView<T> {
	/** Whether Escape and outside presses inside the popup also reach its ancestors. */
	readonly dismissBubbles: BubbleAnswers;
	/** The popup's dismissal: the decisions, and the press being followed. */
	readonly dismiss: Dismissal<T>;
}

/**
 * How an outside press is detected: `intentional` dismisses on an outside `click` whose press
 * began while open; `sloppy` dismisses on the press's start (mouse) or when a touch ends or
 * scrolls away.
 */
export type PressType = "intentional" | "sloppy";

/** The press type, the same for every pointer or one per kind of pointer, fixed or asked each time. */
export type OutsidePressEvent =
	| PressType
	| { mouse: PressType; touch: PressType }
	| (() => PressType | { mouse: PressType; touch: PressType });

/**
 * Whether Escape and outside presses inside a popup also dismiss its ancestors. A boolean answers
 * both; otherwise outside presses bubble, and Escape bubbles only when `escapeKey` is `true`.
 */
export type DismissBubbles = boolean | { escapeKey?: boolean | undefined } | undefined;

/** What the end of a press that began inside the popup asks for. */
export interface PressEnd {
	readonly pressType: PressType;
	/** Whether the gesture was cancelled: it makes no click. */
	readonly canceled: boolean;
	/** Whether the press's start had its default prevented (a drag handle). */
	readonly startPrevented: boolean;
	/** Whether the press ended in the popup, its anchor or a popup nested in it. */
	readonly endedInTree: boolean;
}

/** The elements of a popup that the containment rules read. */
export type PopupPlace<T extends PlatformTypes> = Pick<
	DismissPopupView<T>,
	"positionerElement" | "anchorElement" | "tree" | "nodeId"
>;

export type Contains<T extends PlatformTypes> = TreeService<T>["contains"];

export type EscapeReason = typeof REASONS.escapeKey;

export type OutsidePressReason = typeof REASONS.outsidePress;

export type TriggerPressReason = typeof REASONS.triggerPress;

/** The change details a dismissal closes with. */
export type DismissChangeDetails<T extends PlatformTypes> = ChangeEventDetails<
	EscapeReason | OutsidePressReason | TriggerPressReason,
	{},
	T
>;

/** What a kind of popup fixes about its dismissal; its store answers them live. */
export interface DismissalProps {
	/**
	 * Whether Escape and outside presses dismiss at all.
	 * @default true
	 */
	readonly enabled?: boolean | undefined;
	/**
	 * How an outside press is detected, per kind of pointer.
	 * @default 'sloppy'
	 */
	readonly outsidePressEvent?: OutsidePressEvent | undefined;
	/**
	 * Whether a press on a trigger closes the popup.
	 * @default false
	 */
	readonly closesOnTriggerPress?: boolean | undefined;
}

/** An Escape that closed the popup: what the platform does with its event. */
export interface EscapeOutcome {
	/** Whether the event's default action is prevented: not when `onOpenChange` cancelled. */
	readonly preventDefault: boolean;
	/** Whether the event stops here, so no ancestor popup closes too. */
	readonly stopPropagation: boolean;
}

/**
 * A press outside the popup, as the platform saw it. `ignored` and `pressBacked` are read only
 * when the press would otherwise dismiss, so a platform may work them out on demand.
 */
export interface OutsidePress<T extends PlatformTypes = PlatformTypes> {
	/** The platform's event, passed on in the change details. */
	readonly event: PlatformEvent<T, OutsidePressReason>;
	/** Core's word for the event: `click` for the end of a press, anything else for its start or a touch. */
	readonly eventType: InteractionEventType | undefined;
	/** The element the press landed on (innermost), or `null` when it landed on none. */
	readonly target: T["element"] | null;
	/** Whether a click reports a press behind it: not one from the keyboard or assistive technology. */
	readonly pressBacked: boolean;
	/**
	 * Whether the platform alone sees that the press never dismisses: it landed on an element added
	 * after the popup opened, or on a scrollbar. Core decides triggers and nested popups itself.
	 */
	readonly ignored: boolean;
	/**
	 * Whether the popup's kind lets this press dismiss it, by its own test of where and how it
	 * landed (a dialog: the main button, and its own backdrop when it has one). Read only when the
	 * press would otherwise dismiss. Absent, it does.
	 */
	readonly dismissible?: boolean | undefined;
}

/** What a popup's dismissal is given once. */
export interface DismissalDeps<T extends PlatformTypes = PlatformTypes> {
	/**
	 * The popup it dismisses, which builds it: an open child in its tree may answer a dismissal
	 * before it.
	 */
	readonly popup: Pick<
		DismissPopupView<T>,
		| "open"
		| "tree"
		| "nodeId"
		| "dismissBubbles"
		| "positionerElement"
		| "anchorElement"
		| "triggers"
	>;
	/** Closes the popup with the dismissal's details. */
	readonly close: (details: DismissChangeDetails<T>) => void;
	/** The platform: its scheduler times the press timers, its tree says where a press landed. */
	readonly platform: Pick<Platform<T>, "scheduler" | "tree">;
}
