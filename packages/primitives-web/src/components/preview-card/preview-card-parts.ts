import { createPreviewCardHandle, PreviewCardHandle } from "@sohedra/primitives-core/preview-card";

import PreviewCardArrow from "./preview-card-arrow.svelte";
import PreviewCardBackdrop from "./preview-card-backdrop.svelte";
import PreviewCardPopup from "./preview-card-popup.svelte";
import PreviewCardPortal from "./preview-card-portal.svelte";
import PreviewCardPositioner from "./preview-card-positioner.svelte";
import PreviewCardRoot from "./preview-card-root.svelte";
import PreviewCardTrigger from "./preview-card-trigger.svelte";
import type {
	PreviewCardArrowProps,
	PreviewCardArrowState,
	PreviewCardBackdropProps,
	PreviewCardBackdropState,
	PreviewCardPopupProps,
	PreviewCardPopupState,
	PreviewCardPortalProps,
	PreviewCardPortalState,
	PreviewCardPositionerProps,
	PreviewCardPositionerState,
	PreviewCardRootActions,
	PreviewCardRootChangeEventDetails,
	PreviewCardRootChangeEventReason,
	PreviewCardRootComponent,
	PreviewCardRootProps,
	PreviewCardRootState,
	PreviewCardTriggerComponent,
	PreviewCardTriggerProps,
	PreviewCardTriggerState,
	PreviewCardViewportProps,
	PreviewCardViewportState,
} from "./preview-card-types.js";
import PreviewCardViewport from "./preview-card-viewport.svelte";

/** Groups all parts of the preview card. Doesn't render its own HTML element. */
export const Root: PreviewCardRootComponent = PreviewCardRoot;
export declare namespace Root {
	export type State = PreviewCardRootState;
	export type Props<Payload = unknown> = PreviewCardRootProps<Payload>;
	export type Actions = PreviewCardRootActions;
	export type ChangeEventReason = PreviewCardRootChangeEventReason;
	export type ChangeEventDetails = PreviewCardRootChangeEventDetails;
}

/** A portal element that moves the popup to a different part of the DOM. Renders a `<div>` element. */
export const Portal = PreviewCardPortal;
export declare namespace Portal {
	export type State = PreviewCardPortalState;
	export type Props = PreviewCardPortalProps;
}

/** A link that opens the preview card. Renders an `<a>` element. */
export const Trigger: PreviewCardTriggerComponent = PreviewCardTrigger;
export declare namespace Trigger {
	export type State = PreviewCardTriggerState;
	export type Props<Payload = unknown> = PreviewCardTriggerProps<Payload>;
}

/** Positions the preview card against the trigger. Renders a `<div>` element. */
export const Positioner = PreviewCardPositioner;
export declare namespace Positioner {
	export type State = PreviewCardPositionerState;
	export type Props = PreviewCardPositionerProps;
}

/** A container for the preview card contents. Renders a `<div>` element. */
export const Popup = PreviewCardPopup;
export declare namespace Popup {
	export type State = PreviewCardPopupState;
	export type Props = PreviewCardPopupProps;
}

/** Displays an element positioned against the preview card anchor. Renders a `<div>` element. */
export const Arrow = PreviewCardArrow;
export declare namespace Arrow {
	export type State = PreviewCardArrowState;
	export type Props = PreviewCardArrowProps;
}

/** An overlay displayed beneath the popup. Renders a `<div>` element. */
export const Backdrop = PreviewCardBackdrop;
export declare namespace Backdrop {
	export type State = PreviewCardBackdropState;
	export type Props = PreviewCardBackdropProps;
}

/** A viewport for displaying content transitions. Renders a `<div>` element. */
export const Viewport = PreviewCardViewport;
export declare namespace Viewport {
	export type Props = PreviewCardViewportProps;
	export type State = PreviewCardViewportState;
}

export { createPreviewCardHandle as createHandle, PreviewCardHandle as Handle };
