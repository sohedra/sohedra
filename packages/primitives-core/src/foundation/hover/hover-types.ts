// The platform's event for a hover change, a popup kind's hover row, and what hover reads of a
// popup beyond the popup base.

import type {
	ClaimedValue,
	PlatformEvent,
	PlatformTypes,
	REASONS,
	Scheduler,
	InteractionEventType,
} from "../kernel/index.js";
import type { PopupBaseView } from "../popup-base/index.js";
import type { PositionerStore, PhysicalSide } from "../position/index.js";
import type { HoverOpening } from "./hover-opening.js";
import type { SafePolygon } from "./hover-safe-polygon.js";

/** The platform's event for a hover change (web: a `MouseEvent`). */
export type HoverEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.triggerHover>;

/** How hovering a trigger opens a popup kind: its row of the behaviour table. */
export interface HoverBehavior {
	/** Whether only mouse-like pointers open it. */
	readonly mouseOnly: boolean;
	/**
	 * What the open delay waits for: the pointer resting on the trigger, or entering it.
	 * `getHoverTiming` turns it into a trigger's hover options.
	 */
	readonly delay: "rest" | "enter";
	/**
	 * Whether a hover change waits for the platform's next update instead of applying at once (a
	 * menu's): a listener after the trigger's sees the popup unchanged.
	 */
	readonly batched?: true | undefined;
}

/** A popup as hover sees it. */
export interface HoverPopupView<T extends PlatformTypes = PlatformTypes> extends PopupBaseView<T> {
	/** The kind's hover row; absent for a popup hover never opens. */
	readonly behavior: { readonly hover?: HoverBehavior | undefined };
	/**
	 * The popup's hover state: its timers, its pointer and the active safe polygon; `null` for a
	 * kind hover never opens.
	 */
	readonly hover: HoverOpening<T> | null;
	/** The mounted Positioner's measured state (for the safe polygon's side). */
	readonly positionerClaim: ClaimedValue<PositionerStore<T>>;
	/** Whether a hovered popup stays open now. */
	readonly hoverPopupEnabled: boolean;
	/** How long a hover close waits once the pointer leaves the popup. */
	readonly closeDelay: number;
	/** Whether a trigger with these options opens the popup on hover now. */
	triggerHoverEnabled(openOnHover: boolean, disabled: boolean): boolean;
}

/** A platform listener tracking the safe polygon (web: a document `mousemove`), and its removal. */
export interface CloseTracker<T extends PlatformTypes = PlatformTypes> {
	readonly handler: (event: HoverEvent<T>) => void;
	stop(): void;
}

/** What a popup's hover state is given once. */
export interface HoverOpeningDeps {
	/** The platform's clock and frames. */
	readonly scheduler: Scheduler;
}

/** A hover delay: one value, or separate open and close delays. */
export type HoverDelay = number | Partial<{ open: number; close: number }>;

/** What a trigger's hover timing is made of: the three fields of `HoverTriggerOptions` it fills. */
export interface HoverTiming {
	readonly mouseOnly: boolean;
	readonly restMs: number;
	readonly delay: HoverDelay | undefined;
}

/** A measured box, as `getBoundingClientRect()` returns it. */
export interface Box {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
	readonly width: number;
	readonly height: number;
}

/** One pointer move, measured by the platform. */
export interface SafePolygonInput {
	readonly clientX: number;
	readonly clientY: number;
	readonly isLeave: boolean;
	readonly isOverPopup: boolean;
	readonly isOverAnchor: boolean;
	/** Whether a leave's related target is inside the popup. */
	readonly leavingIntoPopup: boolean;
	readonly hasOpenChild: boolean;
	/** Read lazily: only when the decision needs geometry. */
	readonly measure: () => { anchor: Box; popup: Box };
	readonly now: number;
}

/**
 * What to do after a pointer move: keep the popup open, close it, or close it unless another
 * move arrives within 40ms (the cursor is in the safe triangle but hasn't landed yet).
 */
export type SafePolygonDecision = "stay" | "close" | "close-soon";

/** Where one hover-out stands between two pointer moves. */
export interface SafePolygonTrack {
	/** The popup's physical side of the trigger. */
	readonly side: PhysicalSide;
	/** Where the pointer left the trigger. */
	readonly x: number;
	readonly y: number;
	/** Whether the pointer has reached the popup (or come back onto the trigger). */
	readonly hasLanded: boolean;
	/** The last move the speed check measured, if any. */
	readonly lastX: number | null;
	readonly lastY: number | null;
	readonly lastTime: number;
}

/** A pointer move the platform measured, for the safe polygon. */
export type SafePolygonMove = Omit<SafePolygonInput, "hasOpenChild" | "now">;

/** What one hover-out's safe polygon at work is given once. */
export interface SafePolygonSessionDeps<T extends PlatformTypes = PlatformTypes> {
	/** Where the pointer left the trigger, against the popup's side. */
	readonly polygon: SafePolygon;
	/** The popup the pointer travels to: an open child keeps it open. */
	readonly popup: Pick<HoverPopupView<T>, "tree" | "nodeId" | "platform">;
	/** Closes the popup. */
	readonly close: () => void;
}

/** A trigger's hover props. Read when a pointer event arrives, so they may change freely. */
export interface TriggerHoverProps<T extends PlatformTypes = PlatformTypes> {
	/** Whether hovering the trigger opens the popup. */
	readonly enabled: boolean;
	/** Only mouse-like pointers open on hover. */
	readonly mouseOnly: boolean;
	/** Opens once the pointer rests this long on the trigger. */
	readonly restMs: number;
	/** How long to wait before opening and closing, in ms. */
	readonly delay: HoverDelay | undefined;
	/** Whether the safe polygon keeps the popup open while the pointer travels to it. */
	readonly safePolygon: boolean;
	/** Asked before each hover open; `false` vetoes it (a pointer over a nested trigger). */
	readonly shouldOpen?: (() => boolean) | undefined;
	/**
	 * What the platform measured for a hover open from `trigger`, passed with the open change
	 * besides its event type (a preview card's hovered line). Absent, an open passes only that.
	 */
	readonly openSource?:
		| ((event: HoverEvent<T>, trigger: T["element"]) => object | undefined)
		| undefined;
}

/** What the platform knows about a pointer entering or moving over a trigger. */
export interface HoverTriggerTarget<T extends PlatformTypes = PlatformTypes> {
	/** The trigger element the pointer is over. */
	readonly trigger: T["element"];
	/**
	 * The interaction, in core's vocabulary (`mouseenter`, `mousemove`), which the platform maps its
	 * native event onto; recorded when it opens the popup.
	 */
	readonly eventType: InteractionEventType | undefined;
	/** Whether it is a registered trigger other than the popup's current anchor. */
	readonly overInactiveTrigger: boolean;
	/** Whether it is inside the popup's current anchor element. */
	readonly withinAnchor: boolean;
}

/** What the platform knows about a pointer leaving a trigger. */
export interface HoverTriggerLeave<T extends PlatformTypes = PlatformTypes> {
	/** The trigger element the listener is on, if any. */
	readonly trigger: T["element"] | null;
	/**
	 * The side of the trigger the popup sits on, when the platform measured it (a popup no
	 * Positioner places); else the Positioner's side.
	 */
	readonly side?: PhysicalSide | undefined;
	/** Whether the pointer moved into another enabled trigger. */
	readonly intoEnabledTrigger: boolean;
	/** Whether the pointer moved into the popup. */
	readonly intoPopup: boolean;
	readonly clientX: number;
	readonly clientY: number;
}

/** What a trigger's hover store is given once. */
export interface TriggerHoverDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup it opens and closes: a function, since a handle can give the trigger another. */
	readonly popup: () => HoverPopupView<T>;
	/**
	 * Lets the platform apply a committed hover change at once (web: `flushSync`), so running
	 * animations see the new state.
	 */
	readonly flush: () => void;
}

/** The popup element's hover props. Read when a pointer event arrives. */
export interface PopupHoverProps {
	/** Whether hovering the popup keeps it open. */
	readonly enabled: boolean;
	/** How long to wait before closing once the pointer leaves, in ms. */
	readonly closeDelay: number;
}

/** What the popup's hover store is given once. */
export interface PopupHoverDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup it keeps open and closes. */
	readonly popup: HoverPopupView<T>;
	/**
	 * Lets the platform apply a committed hover change at once (web: `flushSync`), so running
	 * animations see the new state.
	 */
	readonly flush: () => void;
}
