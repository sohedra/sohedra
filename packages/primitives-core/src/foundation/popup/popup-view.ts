// What a popup's interactions and wirings read of a popup and ask of it, on every platform: the
// views dismissal, focus, hover and placement each declare (over `PopupBaseView`), and what only
// the popup's own parts use. A popup store satisfies it as it is.

import type { DismissInteraction, DismissPopupView } from "../dismiss/index.js";
import type { FocusPopupView } from "../focus/index.js";
import type { HoverPopupView } from "../hover/index.js";
import type { ClaimedValue, OpenChangeDetails, PlatformTypes } from "../kernel/index.js";
import type { PositionerStore, PositionPopupView } from "../position/index.js";
import type { ActiveTriggerStore } from "./popup-active-trigger-store.svelte.js";
import type { PopupBehavior } from "./popup-behavior.js";
import type { PopupTriggerMap } from "./popup-trigger-map.js";
import type { PopupTriggerData } from "./popup-types.js";

/**
 * Everything a popup's interactions and wirings read of a popup, and what they ask of it. The
 * names are a popup store's own, so a part hands its store over as it is; the kind's answers
 * (the focus manager's, hover's, the scroll lock's) are the store's live answers for its kind.
 */
export interface PopupView<T extends PlatformTypes = PlatformTypes>
	extends DismissPopupView<T>, FocusPopupView<T>, HoverPopupView<T>, PositionPopupView<T> {
	// Members two views read differently, at their full type
	/** The kind's row of the behaviour table: which interactions its parts wire. */
	readonly behavior: PopupBehavior;
	/** The popup's dismissal: the decisions, and the press being followed. */
	readonly dismiss: DismissInteraction<T>;
	/** Which registered trigger the popup belongs to. */
	readonly activeTrigger: ActiveTriggerStore<T>;
	/** The popup's registered triggers. */
	readonly triggers: PopupTriggerMap<T>;

	// Open state
	/** Whether a closed popup is waiting for its exit animations before unmounting. */
	readonly awaitingUnmount: boolean;
	/** Why the popup last opened or closed. */
	readonly openChangeReason: string | null;
	/** The popup element's id, claimed while the element is in the document. */
	readonly popupIdClaim: ClaimedValue<string>;

	// The kind's answers
	/** Whether the focus manager is off now. */
	readonly focusManagerDisabled: boolean;
	/** Whether the popup traps focus now. */
	readonly focusManagerModal: boolean;
	/** Whether focus leaving the popup closes it now. */
	readonly closeOnFocusOut: boolean;
	/** Whether the trigger with `triggerId` renders the focus guards now. */
	hasTriggerFocusGuards(triggerId: string | undefined): boolean;
	/** The initial focus: the part's prop when given, else the kind's default. */
	resolveInitialFocus<Target>(initialFocus: Target | undefined): unknown;

	/** Whether the trigger with `triggerId` opened the popup: its `aria-expanded`. */
	isOpenedBy(triggerId: string | undefined): boolean;
	/** Calls `listener` with each open change; returns the removal. */
	followOpenChanges(listener: (details: OpenChangeDetails<T>) => void): () => void;

	// Intents
	/** Blocks pointer input outside a hover-opened popup, or frees it. */
	setPointerBlock(block: boolean): void;
	/** Frees the pointer input a hover block holds. */
	clearPointerBlock(): void;
	/** Makes `value` the popup's mounted Positioner until the returned release. */
	claimPositioner(token: object, value: PositionerStore<T>): () => void;
	setPopupElement(element: T["element"] | null): void;
	/** Reports a finished opening. */
	completeOpen(): void;
	/** Ends the closing phase. */
	unmount(): void;
	/** Registers a trigger element under `id` with its data; returns the unregistration. */
	registerTrigger(id: string, element: T["element"], data: PopupTriggerData<unknown>): () => void;
	/** While the trigger `id` owns the mounted popup, its element and data are the popup's. */
	forwardTriggerData(
		id: string,
		element: T["element"] | null,
		data: PopupTriggerData<unknown>,
	): void;
	/** The trigger reads this popup until the returned leave. */
	joinTrigger(): () => void;
}
