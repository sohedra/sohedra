import type {
	PreviewCardArrowState,
	PreviewCardBackdropState,
	PreviewCardHandle,
	PreviewCardInstantType,
	PreviewCardPopupState,
	PreviewCardPortalState,
	PreviewCardPositionerState,
	PreviewCardRootChangeEventDetails as PlatformPreviewCardRootChangeEventDetails,
	PreviewCardRootChangeEventReason,
	PreviewCardRootState,
	PreviewCardTriggerState,
	PreviewCardViewportState,
	InlineRectCoords,
} from "@sohedra/primitives-core/preview-card";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes, HTMLAnchorAttributes } from "svelte/elements";

import type {
	ConstructorOptions,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";
import type { PortalContainer } from "../../foundation/portal/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	PreviewCardArrowState,
	PreviewCardBackdropState,
	PreviewCardHandle,
	PreviewCardInstantType,
	PreviewCardPopupState,
	PreviewCardPortalState,
	PreviewCardPositionerState,
	PreviewCardRootChangeEventReason,
	PreviewCardRootState,
	PreviewCardTriggerState,
	PreviewCardViewportState,
};

export type PreviewCardRootChangeEventDetails = PlatformPreviewCardRootChangeEventDetails<WebTypes>;

export interface PreviewCardRootProps<Payload = unknown> {
	/**
	 * Whether the preview card is initially open.
	 *
	 * To render a controlled preview card, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Whether the preview card is currently open (`bind:open`). */
	open?: boolean | undefined;
	/** Event handler called when the preview card is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: PreviewCardRootChangeEventDetails) => void)
		| undefined;
	/** Event handler called after any animations complete when the preview card is opened or closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * A handle to associate the preview card with a trigger. If specified, allows external triggers to
	 * control the preview card's open state. Can be created with the `PreviewCard.createHandle()` method.
	 */
	handle?: PreviewCardHandle<Payload> | undefined;
	/** The content of the preview card; receives the `payload` of the active trigger. */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
	/**
	 * ID of the trigger that the preview card is associated with. This is useful in conjunction with the
	 * `open` prop to create a controlled preview card. There's no need to specify this prop when the
	 * preview card is uncontrolled (that is, when the `open` prop is not set).
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the preview card is associated with. This is useful in conjunction with the
	 * `defaultOpen` prop to create an initially open preview card.
	 */
	defaultTriggerId?: string | null | undefined;
}

/** The imperative actions on `bind:this` of a PreviewCard.Root. */
export interface PreviewCardRootActions {
	/**
	 * Ends the closing phase of the preview card after an externally controlled closing animation
	 * finishes. Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the preview card
	 * completes closing on its own.
	 */
	unmount: () => void;
	/** Closes the preview card. */
	close: () => void;
}

/**
 * PreviewCard.Root as a component type, generic over the payload (named here so the package's type
 * declarations can refer to it). The construct signature is the one svelte-check reads to infer
 * `Payload` from the props, so the `children` snippet gets the handle's payload type.
 */
export interface PreviewCardRootComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<PreviewCardRootProps<Payload>>,
	): SvelteComponent<PreviewCardRootProps<Payload>> & {
		$$bindings?: "open";
	} & PreviewCardRootActions;
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: PreviewCardRootProps<Payload>,
	): ReturnType<Component<PreviewCardRootProps<Payload>, PreviewCardRootActions>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "open";
}

/** PreviewCard.Trigger as a component type, generic over the payload. */
export interface PreviewCardTriggerComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<PreviewCardTriggerProps<Payload>>,
	): SvelteComponent<PreviewCardTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: PreviewCardTriggerProps<Payload>,
	): ReturnType<Component<PreviewCardTriggerProps<Payload>>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "ref";
}

export interface PreviewCardTriggerProps<Payload = unknown> extends SohedraComponentProps<
	HTMLAnchorAttributes,
	PreviewCardTriggerState,
	HTMLAnchorElement
> {
	/** A handle to associate the trigger with a preview card. */
	handle?: PreviewCardHandle<Payload> | undefined;
	/** A payload to pass to the preview card when it is opened. */
	payload?: Payload | undefined;
	/**
	 * ID of the trigger. In addition to being forwarded to the rendered element, it is also used
	 * to specify the active trigger for the preview card in controlled mode (with the PreviewCard.Root
	 * `triggerId` prop).
	 */
	id?: string | undefined;
	/**
	 * How long to wait before the preview card opens. Specified in milliseconds.
	 * @default 600
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing the preview card. Specified in milliseconds.
	 * @default 300
	 */
	closeDelay?: number | undefined;
}

export interface PreviewCardPortalProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	PreviewCardPortalState,
	HTMLDivElement
> {
	/**
	 * Whether to keep the portal mounted in the DOM while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	/** A parent element to render the portal element into. */
	container?: PortalContainer;
}

export interface PreviewCardPositionerProps extends AnchoredPositionerProps<PreviewCardPositionerState> {}

export interface PreviewCardPopupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	PreviewCardPopupState,
	HTMLDivElement
> {}

export interface PreviewCardBackdropProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	PreviewCardBackdropState,
	HTMLDivElement
> {}

export interface PreviewCardArrowProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	PreviewCardArrowState,
	HTMLDivElement
> {}

export interface PreviewCardViewportProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	PreviewCardViewportState,
	HTMLDivElement
> {}

/** What the inline step reads of the card: the hovered point it anchors to. */
export interface InlineRectView {
	readonly inlinePoint: InlineRectCoords<Element> | undefined;
}
