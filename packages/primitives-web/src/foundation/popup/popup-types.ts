import type { Platform } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupStoreDeps, HANDLE_STORE } from "@sohedra/primitives-core/foundation/popup";
import type { HTMLAttributes } from "svelte/elements";

import type { FocusTarget } from "../focus/index.js";
import type { Props, WebTypes } from "../kernel/index.js";

/**
 * What a popup Root reads of the dialog it is rendered in: the dialog's node in the popup tree,
 * and whether the dialog itself is nested in a popup.
 */
export interface PopupDialogView {
	readonly nodeId: string | undefined;
	readonly nested: boolean;
}

/** What the Popup part tells `usePopupElement`, from its options function. */
export interface PopupElementOptions {
	/** The user's `id` prop: triggers point `aria-controls` at it while it is claimed. */
	readonly id: string | undefined;
	/** The `initialFocus` prop. */
	readonly initialFocus?: FocusTarget;
	/** The `finalFocus` prop. */
	readonly finalFocus?: FocusTarget;
	/** Whether `finalFocus` is the user's target rather than the part's own default. */
	readonly explicitFinalFocus?: boolean;
	/** Elements outside the popup the focus manager counts as inside it. */
	readonly insideElements?: () => readonly (Element | null)[];
}

/** What `usePopupElement` returns. */
export interface PopupElement {
	/**
	 * For the popup element: the dismissal's handlers and, as attachments inside, the element's
	 * handover to the store, the report of a finished opening and the claim of its id.
	 */
	readonly props: Props;
	/** The element's style: no transitions on the first frame, then a Viewport's measured size. */
	readonly style: string | undefined;
	/** Whether the focus guards render around the popup element. */
	readonly guarded: boolean;
	readonly guardBefore: HTMLAttributes<HTMLSpanElement>;
	readonly guardAfter: HTMLAttributes<HTMLSpanElement>;
}

/** What `usePopupRootDeps` gives a popup store: every dep but `open`, with the whole platform. */
export type PopupRootDeps = Omit<PopupStoreDeps<WebTypes>, "open" | "platform"> & {
	readonly platform: Platform<WebTypes>;
};

/** A handle as a trigger reads it: the store of the Root attached to it, else an inert one. */
export interface PopupTriggerHandle {
	readonly [HANDLE_STORE]: unknown;
}

/** What the trigger part tells `usePopupTrigger`, from its options function. */
export interface PopupTriggerOptions<Data> {
	/** The `handle` prop. */
	readonly handle: PopupTriggerHandle | undefined;
	/** The trigger's id. */
	readonly id: string;
	/** The `disabled` prop. */
	readonly disabled: boolean;
	/** What the trigger forwards to the popup while it owns it. */
	readonly data: Data;
	/** The trigger's hover props, for a kind whose row has `hover`. */
	readonly hover?:
		| {
				readonly openOnHover: boolean;
				readonly delay: number;
				readonly closeDelay: number;
				/**
				 * Whether `delay` also runs from the pointer entering, beside the rest the row asks for:
				 * a submenu opens after it even while the pointer keeps moving.
				 */
				readonly delayFromEnter?: boolean | undefined;
				/** Whether the pointer's first move over the trigger counts as entering it. */
				readonly enterOnMove?: boolean | undefined;
				/** Whether the pointer leaving through `mouseout` drops a pending open. */
				readonly cancelOnMouseOut?: boolean | undefined;
				/**
				 * Whether the safe polygon keeps the popup open while the pointer travels to it.
				 * @default true
				 */
				readonly safePolygon?: boolean | undefined;
				/** Asked before each hover open; `false` vetoes it (a pointer over a nested trigger). */
				readonly shouldOpen?: (() => boolean) | undefined;
				/** What a hover open from the trigger passes with its change (a hovered line). */
				readonly openSource?:
					| ((event: MouseEvent, trigger: Element) => object | undefined)
					| undefined;
		  }
		| undefined;
	/** How long keyboard focus waits to open the popup, for a kind whose row opens on focus. */
	readonly focusDelay?: number | undefined;
	/**
	 * Whether the Root's dismissal reaches the trigger now (a tooltip's: while its trigger owns it
	 * and its interactions run).
	 * @default true
	 */
	readonly dismissEnabled?: boolean | undefined;
}

/** What `usePopupTrigger` returns. */
export interface PopupTrigger<Store> {
	/** The kind's store this trigger reads now: its handle's, else its Root's. */
	readonly store: Store;
	/**
	 * For the trigger element: the handlers of the interactions the popup's kind has, the trigger
	 * marker, and, as an attachment inside, the element's registration under the trigger's id.
	 */
	readonly props: Props;
	/** Whether the focus guards render around the trigger now. */
	readonly guarded: boolean;
	readonly guardBefore: HTMLAttributes<HTMLSpanElement>;
	readonly guardAfter: HTMLAttributes<HTMLSpanElement>;
}
