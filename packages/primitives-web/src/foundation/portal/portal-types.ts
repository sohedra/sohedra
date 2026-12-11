import type { HTMLAttributes } from "svelte/elements";

import type { Props } from "../kernel/index.js";

/** Where a portal renders: an element or shadow root; `null` waits; `undefined` is the body. */
export type PortalContainer = HTMLElement | ShadowRoot | null | undefined;

/** A portal's options, as a plain object the part builds from its props. */
export interface PortalOptions {
	/** The container the portal moves its element into. */
	readonly container: PortalContainer;
}

/** A portal that only moves its element. */
export interface PortalMove {
	/**
	 * The portal element's own props: its marker and, as an attachment inside, the move into the
	 * container.
	 */
	readonly props: Props;
	/** The container the element moves into, once the document is there; `null` while it waits. */
	readonly container: HTMLElement | ShadowRoot | null;
}

/** A portal that also manages focus across it, for a popup that takes focus. */
export interface FocusPortal extends PortalMove {
	/** Whether the two guards around the portal element render (an open non-modal popup). */
	readonly guarded: boolean;
	/** Spread on a `<span>` right before the portal element. It holds an attachment. */
	readonly guardBefore: HTMLAttributes<HTMLSpanElement>;
	/** Spread on a `<span>` right after the portal element. It holds an attachment. */
	readonly guardAfter: HTMLAttributes<HTMLSpanElement>;
}
