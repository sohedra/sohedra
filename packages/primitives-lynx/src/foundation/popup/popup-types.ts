import type { Platform } from "@sohedra/primitives-core/foundation/kernel";
import type { HANDLE_STORE, PopupStoreDeps } from "@sohedra/primitives-core/foundation/popup";
import type { LynxElement } from "@sohedra/svelte-lynx";

import type { PressEvent } from "../button/index.js";
import type { FocusManagerOptions } from "../focus/index.js";
import type { LynxTypes, Props } from "../kernel/index.js";

/** What `usePopupRootDeps` gives a popup store: every dep but `open`, with the whole platform. */
export type PopupRootDeps = Omit<PopupStoreDeps<LynxTypes>, "open" | "platform"> & {
	readonly platform: Platform<LynxTypes>;
};

/** What `usePopupElement` is told, live. */
export interface PopupElementOptions extends FocusManagerOptions {
	/**
	 * Whether the popup still shows its starting style, waiting for sizes that Lynx tells late: its
	 * opening isn't done before that ends. @default false
	 */
	readonly isHeld?: boolean | undefined;
}

/** What `usePopupElement` returns. */
export interface PopupElement {
	/** For the popup's element: its handover to the store, and what hears its animations. */
	readonly props: Props;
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
	/** What the popup gets of the trigger while it owns it, such as its payload. */
	readonly data: Data;
}

/** What `usePopupTrigger` returns. */
export interface PopupTrigger<Store> {
	/** The store of the popup the trigger opens: its handle's while it has one, else its Root's. */
	readonly store: Store;
	/** A press on the trigger: records what it was made with, then calls `open` with the trigger. */
	press(event: PressEvent, open: (trigger: LynxElement) => void): void;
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
