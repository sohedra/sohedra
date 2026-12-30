import type { Orientation as ToolbarOrientation } from "@sohedra/primitives-core/foundation/kernel";

import ToolbarButton from "./toolbar-button.svelte";
import ToolbarGroup from "./toolbar-group.svelte";
import ToolbarInput from "./toolbar-input.svelte";
import ToolbarLink from "./toolbar-link.svelte";
import ToolbarRoot from "./toolbar-root.svelte";
import ToolbarSeparator from "./toolbar-separator.svelte";
import type {
	ToolbarButtonProps,
	ToolbarButtonState,
	ToolbarGroupProps,
	ToolbarGroupState,
	ToolbarInputProps,
	ToolbarInputState,
	ToolbarLinkProps,
	ToolbarLinkState,
	ToolbarRootItemMetadata,
	ToolbarRootOrientation,
	ToolbarRootProps,
	ToolbarRootState,
	ToolbarSeparatorProps,
	ToolbarSeparatorState,
} from "./toolbar-types.js";

/** The orientation of a toolbar. */
export type Orientation = ToolbarOrientation;

/**
 * A container for grouping a set of controls, such as buttons, toggle groups, or menus. Renders a
 * `<view>` element.
 */
export const Root = ToolbarRoot;
export declare namespace Root {
	export type ItemMetadata = ToolbarRootItemMetadata;
	export type Orientation = ToolbarRootOrientation;
	export type State = ToolbarRootState;
	export type Props = ToolbarRootProps;
}

/** Groups several toolbar items or toggles. Renders a `<view>` element. */
export const Group = ToolbarGroup;
export declare namespace Group {
	export type State = ToolbarGroupState;
	export type Props = ToolbarGroupProps;
}

/**
 * A button that can be used as-is or as a trigger for other components. Renders a `<view>`
 * element.
 */
export const Button = ToolbarButton;
export declare namespace Button {
	export type State = ToolbarButtonState;
	export type Props = ToolbarButtonProps;
}

/** A link component. Renders a `<view>` element. */
export const Link = ToolbarLink;
export declare namespace Link {
	export type State = ToolbarLinkState;
	export type Props = ToolbarLinkProps;
}

/** A text field that integrates with Toolbar navigation. Renders an `<input>` element. */
export const Input = ToolbarInput;
export declare namespace Input {
	export type State = ToolbarInputState;
	export type Props = ToolbarInputProps;
}

/**
 * A separator element accessible to screen readers, perpendicular to the toolbar. Renders a
 * `<view>` element.
 */
export const Separator = ToolbarSeparator;
export declare namespace Separator {
	export type State = ToolbarSeparatorState;
	export type Props = ToolbarSeparatorProps;
}
