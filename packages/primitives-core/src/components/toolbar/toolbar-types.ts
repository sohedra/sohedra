import type {
	Orientation,
	TextDirection,
	PlatformTypes,
	OrderService,
} from "../../foundation/kernel/index.js";
import type { ToolbarGroupStore } from "./toolbar-group-store.svelte.js";
import type { ToolbarStore } from "./toolbar-store.svelte.js";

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

/** The Toolbar.Root props the store reads. */
export interface ToolbarStoreProps {
	/** Whether the toolbar's items ignore user interaction. */
	readonly disabled: boolean | undefined;
	/** The axis the arrow keys move along. */
	readonly orientation: ToolbarRootOrientation | undefined;
	/** Whether the arrow keys wrap around the ends. */
	readonly loopFocus: boolean | undefined;
	/** The text direction: Left and Right swap in `rtl`. */
	readonly direction: TextDirection;
}

/** What a toolbar is given once, when it is built. */
export interface ToolbarStoreDeps<T extends PlatformTypes> {
	/** The platform's document order, which sorts the items. */
	readonly order: OrderService<T>;
}

/** The Toolbar.Group props the store reads. */
export interface ToolbarGroupStoreProps {
	/** Whether the group's items ignore user interaction. */
	readonly disabled: boolean | undefined;
}

/** What a toolbar group is given once, when it is built. */
export interface ToolbarGroupStoreDeps<T extends PlatformTypes> {
	/** The toolbar the group belongs to. */
	readonly root: ToolbarStore<T>;
}

/** The props of a toolbar item that can be disabled (Toolbar.Button, Toolbar.Input). */
export interface ToolbarItemStoreProps {
	/** Whether the item ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the item stays focusable while disabled. @default true */
	readonly focusableWhenDisabled: boolean | undefined;
}

/** What a toolbar item is given once, when it is built. */
export interface ToolbarItemStoreDeps<T extends PlatformTypes> {
	/** The toolbar the item belongs to. */
	readonly root: ToolbarStore<T>;
	/** The toolbar group the item sits in, or `null`. */
	readonly group: ToolbarGroupStore<T> | null;
}
