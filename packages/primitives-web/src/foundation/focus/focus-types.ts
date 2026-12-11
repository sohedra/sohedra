import type { FocusPopupView } from "@sohedra/primitives-core/foundation/focus";
import type { REASONS, InteractionType } from "@sohedra/primitives-core/foundation/kernel";
import type { HTMLAttributes } from "svelte/elements";

import type { SohedraChangeEventDetails, WebTypes, Props } from "../kernel/index.js";

/** What a focus manager inside a portal tells the portal, which renders guards for it. */
export interface PortalFocusManagerView {
	readonly modal: boolean;
	/** Whether focus leaving the popup through the portal's last guard closes it. */
	readonly closeOnFocusOut: boolean;
	readonly open: boolean;
	readonly anchorElement: Element | null;
	readonly onOpenChange: (open: boolean, event: FocusEvent) => void;
}

/** What a focus manager reads and writes of the portal its popup renders in. */
export interface FocusPortalView {
	readonly portalNode: HTMLElement | null;
	readonly guardBeforeOutside: HTMLElement | null;
	readonly guardAfterOutside: HTMLElement | null;
	readonly guardBeforeInside: HTMLElement | null;
	readonly guardAfterInside: HTMLElement | null;
	setFocusManagerState(value: PortalFocusManagerView | null): void;
	setGuardBeforeInside(value: HTMLElement | null): void;
	setGuardAfterInside(value: HTMLElement | null): void;
}

/** The details of a close that happens because focus left the popup. */
export type FocusOutDetails = SohedraChangeEventDetails<typeof REASONS.focusOut>;

/** Where focus goes when a popup opens or closes. */
export type FocusTarget =
	| boolean
	| HTMLElement
	| null
	| ((interactionType: InteractionType) => boolean | HTMLElement | null | void)
	| undefined;

/** A popup's focus behaviour, as a plain object the part builds from its props and store. */
export interface FocusManagerOptions {
	/** Whether the manager is off: while unmounted, or for an opening that never takes focus. */
	readonly disabled: boolean;
	/**
	 * Whether focus is trapped and outside content hidden.
	 * @default true
	 */
	readonly modal?: boolean | undefined;
	/**
	 * Where focus goes on open.
	 * @default true
	 */
	readonly initialFocus?: FocusTarget | undefined;
	/**
	 * Where focus returns on close. A target that isn't a boolean is the user's explicit one, which
	 * takes focus even when it moved elsewhere after opening.
	 * @default true
	 */
	readonly returnFocus?: FocusTarget | undefined;
	/**
	 * Whether a `returnFocus` that isn't a boolean is explicit. A part's own default target passes
	 * `false`, so focus that already moved away stays where it is.
	 * @default true
	 */
	readonly explicitReturnFocus?: boolean | undefined;
	/**
	 * Where focus goes when the focused element inside is removed.
	 * @default false
	 */
	readonly restoreFocus?: boolean | "popup" | undefined;
	/**
	 * Whether focus leaving the popup closes it (a non-modal popup's).
	 * @default true
	 */
	readonly closeOnFocusOut?: boolean | undefined;
	/** The kind of input that opened the popup. Only an explicit `null` is a programmatic open. */
	readonly openInteractionType?: InteractionType | null | undefined;
}

/** What a focus manager reads once, from around its Popup part. */
export interface FocusManagerFixed {
	/** The portal the popup renders in, if any. */
	readonly portal: FocusPortalView | null;
	/**
	 * For a popup whose trigger renders focus guards: the Tab bridge between the trigger and the
	 * portalled popup (its store, which keeps the guards).
	 */
	readonly bridge?: FocusPopupView<WebTypes> | undefined;
	/**
	 * Elements rendered outside the popup that count as inside it, read when needed (a
	 * combobox's hidden dismiss buttons). Absent, none.
	 */
	readonly insideElements?: (() => readonly (Element | null)[]) | undefined;
}

export interface FocusManagerGuards {
	/** Whether the Popup renders the two guards around its element. */
	readonly guarded: boolean;
	/** Spread on a `<span>` right before the Popup's element. It holds an attachment. */
	readonly guardBefore: HTMLAttributes<HTMLSpanElement>;
	/** Spread on a `<span>` right after the Popup's element. It holds an attachment. */
	readonly guardAfter: HTMLAttributes<HTMLSpanElement>;
}

/** What a trigger's focus guards read, from the options function. */
export interface TriggerFocusGuardsOptions {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: FocusPopupView<WebTypes>;
	/** The trigger element, once attached. */
	readonly trigger: HTMLElement | null;
}

export interface TriggerFocusGuards {
	/** Spread on a `<span>` right before the trigger's element. It holds an attachment. */
	readonly guardBefore: HTMLAttributes<HTMLSpanElement>;
	/** Spread on a `<span>` right after the trigger's element. It holds an attachment. */
	readonly guardAfter: HTMLAttributes<HTMLSpanElement>;
}

export type Undo = () => void;

/** The locks on one attribute, and the elements that had it before the first lock. */
export interface AttributeLocks {
	readonly counts: WeakMap<Element, number>;
	readonly uncontrolled: WeakSet<Element>;
}

/**
 * The locks every copy of the library on a page shares, so one copy's release never unhides what
 * another's lock still holds. Plain data: copies with the same key read and write it alike.
 */
export interface MarkLocks {
	ariaHidden: AttributeLocks;
	marker: AttributeLocks;
	count: number;
}

/** How markOthers reads, sets and removes one attribute. */
export interface MarkedAttribute {
	readonly name: string;
	readonly value: string;
	isSet(element: Element): boolean;
}

export interface MarkOthersOptions {
	/**
	 * Whether outside elements get `aria-hidden`. Live regions stay exposed, but not
	 * `aria-live="off"` ones: that value makes no live region.
	 */
	ariaHidden?: boolean | undefined;
	/** Whether outside elements get the inert marker. */
	mark?: boolean | undefined;
}

/** What {@link markOutside} did, and how to adjust and undo it. */
export interface OutsideMarking {
	/** The other popup's portal left exposed because it held focus. */
	readonly exempt: Element | null;
	/** Focus moved into another popup's portal: hides again around that portal instead. */
	hideAround(focusedPortal: Element): void;
	undo(): void;
}

export interface MarkOutsideOptions {
	/** The portal the popup renders in. Portals nested in it stay exposed. */
	readonly portalNode: HTMLElement | null | undefined;
	/** Elements outside the popup that stay exposed: guards, the popup's other elements. */
	readonly exposed: readonly Element[];
	/** Whether outside content is also hidden from assistive technology. */
	readonly ariaHidden: boolean;
}

/** What a trigger's opening on focus reads, from its options function. */
export interface FocusOpenOptions {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: FocusPopupView<WebTypes>;
	/** Whether focus on the trigger opens the popup. */
	readonly enabled: boolean;
	/** Waits this long after focus before opening, in ms. */
	readonly delay?: number | undefined;
}

/** What `useFocusOpen` returns. */
export interface FocusOpen {
	/** For the trigger element: its focus handlers (`focusin`/`focusout`, which bubble). */
	readonly props: Props;
}
