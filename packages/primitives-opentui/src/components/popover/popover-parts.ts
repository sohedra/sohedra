import { createPopoverHandle, PopoverHandle } from "@sohedra/primitives-core/popover";

import PopoverPopup from "./popover-popup.svelte";
import PopoverPortal from "./popover-portal.svelte";
import PopoverPositioner from "./popover-positioner.svelte";
import PopoverRoot from "./popover-root.svelte";
import PopoverTrigger from "./popover-trigger.svelte";
import type {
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

/** A box that opens the popover when pressed. Renders a `<box>` element. */
export const Trigger = PopoverTrigger;
export declare namespace Trigger {
	export type State = PopoverTriggerState;
	export type Props<Payload = unknown> = PopoverTriggerProps<Payload>;
}

/** A layer above the app at the renderer's root, for the popup. Renders a `<box>` element. */
export const Portal = PopoverPortal;
export declare namespace Portal {
	export type State = PopoverPortalState;
	export type Props = PopoverPortalProps;
}

/** Positions the popover against the trigger. Renders a `<box>` element. */
export const Positioner = PopoverPositioner;
export declare namespace Positioner {
	export type State = PopoverPositionerState;
	export type Props = PopoverPositionerProps;
}

/** A container for the popover contents. Renders a `<box>` element. */
export const Popup = PopoverPopup;
export declare namespace Popup {
	export type State = PopoverPopupState;
	export type Props = PopoverPopupProps;
}

export { createPopoverHandle as createHandle, PopoverHandle as Handle };
