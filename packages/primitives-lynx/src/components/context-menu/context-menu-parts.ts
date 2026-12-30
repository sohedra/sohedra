import { Positioner as MenuPositioner } from "../menu/menu-parts.js";
import ContextMenuRoot from "./context-menu-root.svelte";
import ContextMenuTrigger from "./context-menu-trigger.svelte";
import type {
	ContextMenuPositionerProps,
	ContextMenuPositionerState,
	ContextMenuRootActions,
	ContextMenuRootChangeEventDetails,
	ContextMenuRootChangeEventReason,
	ContextMenuRootProps,
	ContextMenuRootState,
	ContextMenuTriggerProps,
	ContextMenuTriggerState,
} from "./context-menu-types.js";

/**
 * A component that creates a context menu activated by a long press, or by a desktop's right click.
 * Doesn't render its own element.
 */
export const Root = ContextMenuRoot;
export declare namespace Root {
	export type State = ContextMenuRootState;
	export type Props = ContextMenuRootProps;
	export type Actions = ContextMenuRootActions;
	export type ChangeEventReason = ContextMenuRootChangeEventReason;
	export type ChangeEventDetails = ContextMenuRootChangeEventDetails;
}

/** An area that opens the menu on a long press, or on a desktop's right click. Renders a `<view>` element. */
export const Trigger = ContextMenuTrigger;
export declare namespace Trigger {
	export type State = ContextMenuTriggerState;
	export type Props = ContextMenuTriggerProps;
}

/**
 * Positions the context menu popup against the pointer or a custom anchor. Renders a `<view>`
 * element.
 */
export const Positioner = MenuPositioner;
export declare namespace Positioner {
	export type State = ContextMenuPositionerState;
	export type Props = ContextMenuPositionerProps;
}

// Menu's parts, which a context menu shares.
export {
	Arrow,
	Backdrop,
	CheckboxItem,
	CheckboxItemIndicator,
	Group,
	GroupLabel,
	Item,
	Popup,
	Portal,
	RadioGroup,
	RadioItem,
	RadioItemIndicator,
	Separator,
	SubmenuRoot,
	SubmenuTrigger,
} from "../menu/menu-parts.js";
