// The states and the platform's facts of ContextMenu's own parts; the rest are Menu's.
import type { MenuRootState, MenuTriggerState } from "../menu/index.js";

/** The state of ContextMenu.Root. */
export interface ContextMenuRootState extends MenuRootState {}

/** The state of ContextMenu.Trigger. */
export interface ContextMenuTriggerState extends Omit<MenuTriggerState, "disabled"> {}

/** Where a context menu opened, in the platform's client coordinates. */
export interface ContextMenuAnchorRect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** What the platform knows about a mouse release on an item of a context menu. */
export interface ContextMenuItemReleaseSource {
	readonly x: number;
	readonly y: number;
	/** The released button (2: the secondary one). */
	readonly button: number;
	/** Whether the platform is macOS, where the right-button release can pick an item. */
	readonly mac: boolean;
}

/** What the platform knows about the release that ends the right click that opened the menu. */
export interface ContextMenuReleaseSource {
	/** Whether the release is inside the menu's positioner. */
	readonly insidePositioner: boolean;
	/** The menu tree (`data-rootownerid`) of the popup the release is in, if any. */
	readonly rootOwnerId: string | null;
}
