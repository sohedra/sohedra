import type { LynxElement } from "@sohedra/svelte-lynx";
import type { Snippet } from "svelte";

import type { PartUserProps } from "../kernel/index.js";

/** What a popup's layer reads of its popup. */
export interface PortalPopupView {
	/** Whether the popup is mounted: its layer shows only then. */
	readonly mounted: boolean;
	/** Whether the popup is open: only then is a close request its layer gets passed on. */
	readonly open: boolean;
}

/** What a popup's layer draws. */
export interface PortalPopupProps<State extends object> {
	/** The popup the layer is for. */
	readonly popup: PortalPopupView;
	/** The portal's state. */
	readonly state: State;
	/** What the portal's user passed. */
	readonly user: PartUserProps<State>;
	/** The portal's view. */
	ref?: LynxElement | null | undefined;
	/** What the layer draws below the portal's content. */
	readonly before?: Snippet | undefined;
	/**
	 * Whether the layer only shows something over the page (toasts): the page keeps the keyboard and
	 * Back, and the layer is the page's size, so that an edge of it is one of the page.
	 * @default false
	 */
	readonly isPassive?: boolean | undefined;
	/**
	 * Whether the layer is the last view of the page, or of the layer around it, and no window of its own:
	 * Android draws a window that leaves focus alone above the keyboard, which then gets no tap.
	 * @default false
	 */
	readonly isInPage?: boolean | undefined;
}

/** The layer a popup is in, where one that belongs in the page goes. */
export interface PortalLayerView {
	readonly element: LynxElement | null;
}

/** What a Portal part gives its layer: live props, read while it is drawn. */
export interface PortalLayer<State extends object> {
	/** Whether the portal is mounted. */
	readonly mounted: boolean;
	/** The layer's props. */
	readonly props: PortalPopupProps<State>;
}
