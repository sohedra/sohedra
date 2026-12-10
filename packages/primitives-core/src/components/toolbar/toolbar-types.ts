import type { Orientation } from "../../foundation/kernel/index.js";

/** The orientation of a toolbar. */
export type ToolbarRootOrientation = Orientation;

/**
 * What a toolbar item registers: the toolbar leaves an item out of its navigation when it is
 * disabled and not focusable when disabled.
 */
export interface ToolbarRootItemMetadata {
	/** Whether the item is disabled. */
	readonly disabled: boolean;
	/** Whether the item stays focusable while disabled. */
	readonly focusableWhenDisabled: boolean;
}

/** The state of Toolbar.Root, which its `render` snippet, `class` and `style` receive. */
export interface ToolbarRootState {
	/** Whether the toolbar should ignore user interaction. */
	disabled: boolean;
	/** The orientation of the toolbar. */
	orientation: ToolbarRootOrientation;
}

/** The state of Toolbar.Group. */
export interface ToolbarGroupState extends ToolbarRootState {}

/** The state of Toolbar.Button. */
export interface ToolbarButtonState extends ToolbarRootState {
	/** Whether the button should ignore user interaction. */
	disabled: boolean;
	/** Whether the button remains focusable when disabled. */
	focusable: boolean;
}

/** The state of Toolbar.Input. */
export interface ToolbarInputState extends ToolbarRootState {
	/** Whether the input should ignore user interaction. */
	disabled: boolean;
	/** Whether the input remains focusable when disabled. */
	focusable: boolean;
}

/** The state of Toolbar.Link. */
export interface ToolbarLinkState {
	/** The orientation of the toolbar. */
	orientation: ToolbarRootOrientation;
}
