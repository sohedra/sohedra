import type {
	PopoverRootChangeEventDetails as PlatformPopoverRootChangeEventDetails,
	PopoverArrowState,
	PopoverBackdropState,
	PopoverCloseState,
	PopoverDescriptionState,
	PopoverHandle,
	PopoverPopupState,
	PopoverPortalState,
	PopoverPositionerState,
	PopoverRootChangeEventReason,
	PopoverRootState,
	PopoverTitleState,
	PopoverTriggerState,
	PopoverViewportState,
} from "@sohedra/primitives-core/popover";
import type { LynxElements } from "@sohedra/svelte-lynx";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { FocusTarget } from "../../foundation/focus/index.js";
import type { LynxTypes, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	PopoverArrowState,
	PopoverBackdropState,
	PopoverCloseState,
	PopoverDescriptionState,
	PopoverHandle,
	PopoverPopupState,
	PopoverPortalState,
	PopoverPositionerState,
	PopoverRootChangeEventReason,
	PopoverRootState,
	PopoverTitleState,
	PopoverTriggerState,
	PopoverViewportState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type PopoverRootChangeEventDetails = PlatformPopoverRootChangeEventDetails<LynxTypes>;

/** A part on a view: the view's attributes and the part's state. */
type ViewProps<State> = SohedraComponentProps<LynxElements["view"], State>;

/** A part on a view that a tap, or Enter or Space, presses. */
type PressableProps<State> = SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	State
>;

/** The props of Popover.Root. */
export interface PopoverRootProps<Payload = unknown> {
	/**
	 * Whether the popover is initially open.
	 *
	 * To render a controlled popover, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Whether the popover is currently open (`bind:open`). */
	open?: boolean | undefined;
	/** Event handler called when the popover is opened or closed. */
	onOpenChange?: ((open: boolean, eventDetails: PopoverRootChangeEventDetails) => void) | undefined;
	/** Event handler called after any animations complete when the popover is opened or closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * Determines if the popover enters a modal state when open.
	 * - `true`: a screen reader stays in the popup, and what is below it takes no tap.
	 * - `false`: the rest of the page can still be used.
	 * - `'trap-focus'`: a screen reader stays in the popup, and what is below it still takes taps.
	 *
	 * A screen reader stays in a popup only if it has a Popover.Close, so that there is a way out.
	 * @default false
	 */
	modal?: boolean | "trap-focus" | undefined;
	/**
	 * ID of the trigger that the popover is associated with.
	 * This is useful in conjunction with the `open` prop to create a controlled popover.
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the popover is associated with.
	 * This is useful in conjunction with the `defaultOpen` prop to create an initially open popover.
	 */
	defaultTriggerId?: string | null | undefined;
	/**
	 * A handle to associate the popover with a trigger.
	 * If specified, allows external triggers to control the popover's open state.
	 */
	handle?: PopoverHandle<Payload> | undefined;
	/** The content of the popover; receives the `payload` of the active trigger. */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
}

/** The imperative actions on `bind:this` of a Popover.Root. */
export interface PopoverRootActions {
	/** Ends the closing phase of the popover. */
	unmount: () => void;
	/** Closes the popover. */
	close: () => void;
}

/**
 * The props of Popover.Trigger. Lynx has no native button (`nativeButton`). A phone has no mouse, and a
 * desktop's doesn't open the popover on hover yet (`openOnHover`, `delay`, `closeDelay`).
 */
export interface PopoverTriggerProps<Payload = unknown> extends Omit<
	PressableProps<PopoverTriggerState>,
	"id"
> {
	/** Associates the trigger with a popover it is outside of. Create it with `Popover.createHandle()`. */
	handle?: PopoverHandle<Payload> | undefined;
	/** A payload to pass to the popover when it is opened. */
	payload?: Payload | undefined;
	/**
	 * ID of the trigger. In addition to being forwarded to the rendered element, it is also used
	 * to specify the active trigger for the popover in controlled mode (with the Popover.Root
	 * `triggerId` prop).
	 */
	id?: string | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/**
 * Popover.Root as a component type, generic over the payload (named here so the package's type
 * declarations can refer to it). The construct signature is the one svelte-check reads to infer
 * `Payload` from the props, so the `children` snippet gets the active trigger's payload type.
 */
export interface PopoverRootComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<PopoverRootProps<Payload>>,
	): SvelteComponent<PopoverRootProps<Payload>> & { $$bindings?: "open" } & PopoverRootActions;
	<Payload = unknown>(
		internals: unknown,
		props: PopoverRootProps<Payload>,
	): ReturnType<Component<PopoverRootProps<Payload>, PopoverRootActions>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open";
}

/** Popover.Trigger as a component type, generic over the payload. */
export interface PopoverTriggerComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<PopoverTriggerProps<Payload>>,
	): SvelteComponent<PopoverTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		internals: unknown,
		props: PopoverTriggerProps<Payload>,
	): ReturnType<Component<PopoverTriggerProps<Payload>>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref";
}

/**
 * The props of Popover.Portal. Lynx has one place for a popup's layer, an `<overlay>` at the page's
 * root (`container`). On a phone its view fills the screen; a `style` with a size overrides that.
 */
export interface PopoverPortalProps extends Omit<ViewProps<PopoverPortalState>, "event-through"> {
	/**
	 * Whether to keep the portal mounted while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of Popover.Positioner. */
export interface PopoverPositionerProps extends AnchoredPositionerProps<PopoverPositionerState> {}

/** The props of Popover.Popup. */
export interface PopoverPopupProps extends ViewProps<PopoverPopupState> {
	/**
	 * Determines the element to focus when the popover is opened.
	 * On a phone that is the screen reader's focus, and it moves to the first text in the popup. A text
	 * field takes focus only when named here, as its keyboard opens then. On a desktop it moves to the first
	 * control, or to the popup without one.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (the first text or control).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`touch`, or `mouse` or `keyboard` on a desktop).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	initialFocus?: FocusTarget | undefined;
	/**
	 * Determines the element to focus when the popover is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`touch`, or `mouse` or `keyboard` on a desktop).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	finalFocus?: FocusTarget | undefined;
}

/** The props of Popover.Arrow. On iOS the arrow is centred by the size it mounted with. */
export interface PopoverArrowProps extends ViewProps<PopoverArrowState> {}

/**
 * The props of Popover.Backdrop. It covers the screen beneath the popup, so a tap outside the popup
 * lands on it and nothing below it.
 */
export interface PopoverBackdropProps extends Omit<
	ViewProps<PopoverBackdropState>,
	"event-through"
> {}

/** The props of Popover.Title. Nothing on Lynx reads the popup's label yet. */
export interface PopoverTitleProps extends Omit<ViewProps<PopoverTitleState>, "id"> {
	/** The id of the title's view, which the popover keeps as its title's. */
	id?: string | undefined;
}

/** The props of Popover.Description. Nothing on Lynx reads the popup's description yet. */
export interface PopoverDescriptionProps extends Omit<ViewProps<PopoverDescriptionState>, "id"> {
	/** The id of the description's view, which the popover keeps as its description's. */
	id?: string | undefined;
}

/** The props of Popover.Close. Lynx has no native button (`nativeButton`). */
export interface PopoverCloseProps extends PressableProps<PopoverCloseState> {
	/**
	 * Whether the button should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/**
 * The props of Popover.Viewport. No transitions yet: the previous content is gone at once, and the
 * popup takes its new size without animating.
 */
export interface PopoverViewportProps extends ViewProps<PopoverViewportState> {}
