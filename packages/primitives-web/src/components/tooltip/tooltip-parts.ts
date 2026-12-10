import { createTooltipHandle, TooltipHandle } from "@sohedra/primitives-core/tooltip";

import TooltipArrow from "./tooltip-arrow.svelte";
import TooltipPopup from "./tooltip-popup.svelte";
import TooltipPortal from "./tooltip-portal.svelte";
import TooltipPositioner from "./tooltip-positioner.svelte";
import TooltipProvider from "./tooltip-provider.svelte";
import TooltipRoot from "./tooltip-root.svelte";
import TooltipTrigger from "./tooltip-trigger.svelte";
import type {
	TooltipArrowProps,
	TooltipArrowState,
	TooltipPopupProps,
	TooltipPopupState,
	TooltipPortalProps,
	TooltipPortalState,
	TooltipPositionerProps,
	TooltipPositionerState,
	TooltipProviderProps,
	TooltipProviderState,
	TooltipRootActions,
	TooltipRootChangeEventDetails,
	TooltipRootChangeEventReason,
	TooltipRootComponent,
	TooltipRootProps,
	TooltipRootState,
	TooltipTriggerComponent,
	TooltipTriggerProps,
	TooltipTriggerState,
	TooltipViewportProps,
	TooltipViewportState,
} from "./tooltip-types.js";
import TooltipViewport from "./tooltip-viewport.svelte";

/** Groups all parts of the tooltip. Doesn't render its own HTML element. */
export const Root: TooltipRootComponent = TooltipRoot;
export declare namespace Root {
	export type State = TooltipRootState;
	export type Props<Payload = unknown> = TooltipRootProps<Payload>;
	export type Actions = TooltipRootActions;
	export type ChangeEventReason = TooltipRootChangeEventReason;
	export type ChangeEventDetails = TooltipRootChangeEventDetails;
}

/** An element to attach the tooltip to. Renders a `<button>` element. */
export const Trigger: TooltipTriggerComponent = TooltipTrigger;
export declare namespace Trigger {
	export type State = TooltipTriggerState;
	export type Props<Payload = unknown> = TooltipTriggerProps<Payload>;
}

/** A portal element that moves the popup to a different part of the DOM. Renders a `<div>` element. */
export const Portal = TooltipPortal;
export declare namespace Portal {
	export type State = TooltipPortalState;
	export type Props = TooltipPortalProps;
}

/** Positions the tooltip against the trigger. Renders a `<div>` element. */
export const Positioner = TooltipPositioner;
export declare namespace Positioner {
	export type State = TooltipPositionerState;
	export type Props = TooltipPositionerProps;
}

/** A container for the tooltip contents. Renders a `<div>` element. */
export const Popup = TooltipPopup;
export declare namespace Popup {
	export type State = TooltipPopupState;
	export type Props = TooltipPopupProps;
}

/** Displays an element positioned against the tooltip anchor. Renders a `<div>` element. */
export const Arrow = TooltipArrow;
export declare namespace Arrow {
	export type State = TooltipArrowState;
	export type Props = TooltipArrowProps;
}

/** Provides a shared delay for multiple tooltips. Doesn't render its own HTML element. */
export const Provider = TooltipProvider;
export declare namespace Provider {
	export type State = TooltipProviderState;
	export type Props = TooltipProviderProps;
}

/** A viewport for displaying content transitions. Renders a `<div>` element. */
export const Viewport = TooltipViewport;
export declare namespace Viewport {
	export type Props = TooltipViewportProps;
	export type State = TooltipViewportState;
}

export { createTooltipHandle as createHandle, TooltipHandle as Handle };
