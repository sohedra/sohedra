import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import type {
	ToolbarButtonState,
	ToolbarGroupState,
	ToolbarInputState,
	ToolbarLinkState,
	ToolbarRootItemMetadata,
	ToolbarRootOrientation,
	ToolbarRootState,
} from "@sohedra/primitives-core/toolbar";
import type {
	HTMLAnchorAttributes,
	HTMLAttributes,
	HTMLButtonAttributes,
	HTMLInputAttributes,
} from "svelte/elements";

import type { NativeButtonProps, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { SeparatorProps, SeparatorState } from "../separator/index.js";

export type {
	ToolbarButtonState,
	ToolbarGroupState,
	ToolbarInputState,
	ToolbarLinkState,
	ToolbarRootItemMetadata,
	ToolbarRootOrientation,
	ToolbarRootState,
};

/** The props of Toolbar.Root. */
export interface ToolbarRootProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	ToolbarRootState,
	HTMLDivElement
> {
	/**
	 * Whether the toolbar should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The orientation of the toolbar.
	 * @default 'horizontal'
	 */
	orientation?: ToolbarRootOrientation | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item when the end of the list is reached
	 * while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
}

/** The props of Toolbar.Group. */
export interface ToolbarGroupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	ToolbarGroupState,
	HTMLDivElement
> {
	/**
	 * When `true` all toolbar items in the group are disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Toolbar.Button. */
export interface ToolbarButtonProps
	extends
		NativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, ToolbarButtonState, HTMLButtonElement> {
	/**
	 * When `true` the item is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * When `true` the item remains focusable when disabled.
	 * @default true
	 */
	focusableWhenDisabled?: boolean | undefined;
}

/** The props of Toolbar.Link. */
export interface ToolbarLinkProps extends SohedraComponentProps<
	HTMLAnchorAttributes,
	ToolbarLinkState,
	HTMLAnchorElement
> {}

/** The props of Toolbar.Input. */
export interface ToolbarInputProps extends SohedraComponentProps<
	HTMLInputAttributes,
	ToolbarInputState,
	HTMLInputElement
> {
	/**
	 * When `true` the item is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * When `true` the item remains focusable when disabled.
	 * @default true
	 */
	focusableWhenDisabled?: boolean | undefined;
}

/** The state of Toolbar.Separator. */
export interface ToolbarSeparatorState extends SeparatorState {}

/** The props of Toolbar.Separator. */
export interface ToolbarSeparatorProps extends SeparatorProps {
	/** The orientation of the separator. Perpendicular to the toolbar's by default. */
	orientation?: Orientation | undefined;
}
