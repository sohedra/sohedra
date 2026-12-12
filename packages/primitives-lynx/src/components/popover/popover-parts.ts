import { createPopoverHandle, PopoverHandle } from "@sohedra/primitives-core/popover";

import PopoverArrow from "./popover-arrow.svelte";
import PopoverPopup from "./popover-popup.svelte";
import PopoverPortal from "./popover-portal.svelte";
import PopoverPositioner from "./popover-positioner.svelte";
import PopoverRoot from "./popover-root.svelte";
import PopoverTrigger from "./popover-trigger.svelte";
import type {
	PopoverArrowProps,
	PopoverArrowState,
	PopoverPopupProps,
	PopoverPopupState,
	PopoverPortalProps,
	PopoverPortalState,
	PopoverPositionerProps,
	PopoverPositionerState,
	PopoverRootActions,
	PopoverRootChangeEventDetails,
	PopoverRootChangeEventReason,
	PopoverRootProps,
	PopoverRootState,
	PopoverTriggerProps,
	PopoverTriggerState,
} from "./popover-types.js";

/** Groups all parts of the popover. Doesn't render its own element. */
export const Root = PopoverRoot;
export declare namespace Root {
	export type State = PopoverRootState;
	export type Props<Payload = unknown> = PopoverRootProps<Payload>;
	export type Actions = PopoverRootActions;
	export type ChangeEventReason = PopoverRootChangeEventReason;
	export type ChangeEventDetails = PopoverRootChangeEventDetails;
}

/** A view that opens the popover when tapped. Renders a `<view>` element. */
export const Trigger = PopoverTrigger;
export declare namespace Trigger {
	export type State = PopoverTriggerState;
	export type Props<Payload = unknown> = PopoverTriggerProps<Payload>;
}

/** A layer above the page for the popup, in an `<overlay>`. Renders a `<view>` element. */
export const Portal = PopoverPortal;
export declare namespace Portal {
	export type State = PopoverPortalState;
	export type Props = PopoverPortalProps;
}

/** Positions the popover against the trigger. Renders a `<view>` element. */
export const Positioner = PopoverPositioner;
export declare namespace Positioner {
	export type State = PopoverPositionerState;
	export type Props = PopoverPositionerProps;
}

/** A container for the popover contents. Renders a `<view>` element. */
export const Popup = PopoverPopup;
export declare namespace Popup {
	export type State = PopoverPopupState;
	export type Props = PopoverPopupProps;
}

/** Displays an element positioned against the popover anchor. Renders a `<view>` element. */
export const Arrow = PopoverArrow;
export declare namespace Arrow {
	export type State = PopoverArrowState;
	export type Props = PopoverArrowProps;
}

export { createPopoverHandle as createHandle, PopoverHandle as Handle };
