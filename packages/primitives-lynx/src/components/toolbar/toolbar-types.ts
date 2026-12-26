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
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { SohedraComponentProps } from "../../foundation/kernel/index.js";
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
	LynxElements["view"],
	ToolbarRootState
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
	LynxElements["view"],
	ToolbarGroupState
> {
	/**
	 * When `true` all toolbar items in the group are disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Toolbar.Button. Lynx has no native button (`nativeButton`). */
export interface ToolbarButtonProps extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	ToolbarButtonState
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

/** The props of Toolbar.Link. Lynx has no element that follows a link: go there in `ontap`. */
export interface ToolbarLinkProps extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	ToolbarLinkState
> {}

/** The props of Toolbar.Input. */
export interface ToolbarInputProps extends Omit<
	SohedraComponentProps<LynxElements["input"], ToolbarInputState>,
	"default-value"
> {
	/** The text it starts with, unless it is given a `value`. */
	defaultValue?: string | undefined;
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
