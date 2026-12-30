import type { Platform } from "@sohedra/primitives-core/foundation/kernel";
import type { HANDLE_STORE, PopupStoreDeps } from "@sohedra/primitives-core/foundation/popup";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { PressEvent } from "../button/index.js";
import type { OpenTUITypes, Props } from "../kernel/index.js";

/** What `usePopupRootDeps` gives a popup store: every dep but `open`, with the whole platform. */
export type PopupRootDeps = Omit<PopupStoreDeps<OpenTUITypes>, "open" | "platform"> & {
	readonly platform: Platform<OpenTUITypes>;
};

/** What `usePopupElement` returns. */
export interface PopupElement {
	/** Hands the popup's element to its store, for `{@attach}`. */
	readonly attach: (element: OpenTUIElement) => () => void;
}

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
	/** Whether the trigger is off. */
	readonly disabled: boolean;
	/** What the popup gets of the trigger while it owns it, such as its payload. */
	readonly data: Data;
	/** How the mouse on the trigger opens the popup, for a kind hover opens. */
	readonly hover?: PopupTriggerHover | undefined;
	/** Whether a press on the trigger closes the popup now, for a kind it closes. */
	readonly dismissEnabled?: boolean | undefined;
}

/** A trigger's hover props. */
export interface PopupTriggerHover {
	/** The `openOnHover` prop. */
	readonly openOnHover: boolean;
	/** The `delay` prop, in ms. */
	readonly delay: number;
	/** The `closeDelay` prop, in ms. */
	readonly closeDelay: number;
	/**
	 * Whether the popup stays open while the mouse travels to it.
	 * @default true
	 */
	readonly safePolygon?: boolean | undefined;
	/** Asked before each hover open; `false` vetoes it. */
	readonly shouldOpen?: (() => boolean) | undefined;
	/** Called once the mouse is off the trigger. */
	readonly left?: (() => void) | undefined;
}

/** What `usePopupTrigger` returns. */
export interface PopupTrigger<Store> {
	/** The store of the popup the trigger opens: its handle's while it has one, else its Root's. */
	readonly store: Store;
	/** The trigger's element, which OpenTUI's events don't name; `null` until it attaches. */
	readonly element: OpenTUIElement | null;
	/** A press on the trigger: records what it was made with, then calls `open` with the trigger. */
	press(event: PressEvent, open: (trigger: OpenTUIElement) => void): void;
	/** For the trigger's element. */
	readonly props: Props;
}

/**
 * What a popup Root reads of the dialog it is rendered in: the dialog's node in the popup tree,
 * and whether the dialog itself is nested in a popup.
 */
export interface PopupDialogView {
	readonly nodeId: string | undefined;
	readonly nested: boolean;
}
