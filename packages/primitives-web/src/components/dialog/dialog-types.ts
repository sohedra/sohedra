import type {
	DialogBackdropState,
	DialogCloseState,
	DialogDescriptionState,
	DialogHandle,
	DialogPopupState,
	DialogPortalState,
	DialogRootChangeEventDetails as PlatformDialogRootChangeEventDetails,
	DialogRootChangeEventReason,
	DialogRootState,
	DialogTitleState,
	DialogTriggerState,
	DialogViewportState,
} from "@sohedra/primitives-core/dialog";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type { FocusTarget } from "../../foundation/focus/index.js";
import type {
	ConstructorOptions,
	NativeButtonProps,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";
import type { PortalContainer } from "../../foundation/portal/index.js";

export type {
	DialogBackdropState,
	DialogCloseState,
	DialogDescriptionState,
	DialogHandle,
	DialogPopupState,
	DialogPortalState,
	DialogRootChangeEventReason,
	DialogRootState,
	DialogTitleState,
	DialogTriggerState,
	DialogViewportState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type DialogRootChangeEventDetails = PlatformDialogRootChangeEventDetails<WebTypes>;

/** The props of Dialog.Root. */
export interface DialogRootProps<Payload = unknown> {
	/** Whether the dialog is currently open (`bind:open`). */
	open?: boolean | undefined;
	/**
	 * Whether the dialog is initially open.
	 *
	 * To render a controlled dialog, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/**
	 * Determines if the dialog enters a modal state when open.
	 * - `true`: user interaction is limited to just the dialog: focus is trapped, document page scroll is locked, and pointer interactions on outside elements are disabled.
	 * - `false`: user interaction with the rest of the document is allowed.
	 * - `'trap-focus'`: focus is trapped inside the dialog, but document page scroll is not locked and pointer interactions outside of it remain enabled.
	 *
	 * When `modal` is `true` or `'trap-focus'`, render `<Dialog.Close>` inside `<Dialog.Popup>` so
	 * touch screen readers can escape the popup.
	 * @default true
	 */
	modal?: boolean | "trap-focus" | undefined;
	/** Event handler called when the dialog is opened or closed. */
	onOpenChange?: ((open: boolean, eventDetails: DialogRootChangeEventDetails) => void) | undefined;
	/** Event handler called after any animations complete when the dialog is opened or closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * Whether to prevent the dialog from closing on outside presses.
	 * For non-modal dialogs, this also prevents the dialog from closing when focus moves outside of it.
	 * @default false
	 */
	disablePointerDismissal?: boolean | undefined;
	/**
	 * A handle to associate the dialog with a trigger.
	 * If specified, allows external triggers to control the dialog's open state.
	 * Can be created with the Dialog.createHandle() method.
	 */
	handle?: DialogHandle<Payload> | undefined;
	/** The content of the dialog; receives the `payload` of the active trigger. */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
	/**
	 * ID of the trigger that the dialog is associated with.
	 * This is useful in conjunction with the `open` prop to create a controlled dialog.
	 * There's no need to specify this prop when the dialog is uncontrolled (that is, when the `open` prop is not set).
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the dialog is associated with.
	 * This is useful in conjunction with the `defaultOpen` prop to create an initially open dialog.
	 */
	defaultTriggerId?: string | null | undefined;
}

/** The imperative actions on `bind:this` of a Dialog.Root. */
export interface DialogRootActions {
	/**
	 * Ends the closing phase of the dialog after an externally controlled closing animation
	 * finishes. Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the dialog
	 * completes closing on its own. Whether it leaves the DOM is decided by `keepMounted` on the
	 * portal.
	 */
	unmount: () => void;
	/** Closes the dialog imperatively when called. */
	close: () => void;
}

/**
 * Dialog.Root as a component type, generic over the payload (named here so the package's type
 * declarations can refer to it). The construct signature is the one svelte-check reads to infer
 * `Payload` from the props, so the `children` snippet gets the handle's payload type.
 */
export interface DialogRootComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<DialogRootProps<Payload>>,
	): SvelteComponent<DialogRootProps<Payload>> & { $$bindings?: "open" } & DialogRootActions;
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: DialogRootProps<Payload>,
	): ReturnType<Component<DialogRootProps<Payload>, DialogRootActions>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open";
}

/** Dialog.Trigger as a component type, generic over the payload. */
export interface DialogTriggerComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<DialogTriggerProps<Payload>>,
	): SvelteComponent<DialogTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: DialogTriggerProps<Payload>,
	): ReturnType<Component<DialogTriggerProps<Payload>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref";
}

/** The props of Dialog.Trigger. */
export interface DialogTriggerProps<Payload = unknown>
	extends
		NativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, DialogTriggerState, HTMLElement> {
	/**
	 * A handle to associate the trigger with a dialog.
	 * Can be created with the Dialog.createHandle() method.
	 */
	handle?: DialogHandle<Payload> | undefined;
	/** A payload to pass to the dialog when it is opened. */
	payload?: Payload | undefined;
	/**
	 * ID of the trigger. In addition to being forwarded to the rendered element, it is also used
	 * to specify the active trigger for the dialog in controlled mode (with the Dialog.Root
	 * `triggerId` prop).
	 */
	id?: string | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Dialog.Portal. */
export interface DialogPortalProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DialogPortalState,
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

/** The props of Dialog.Popup. */
export interface DialogPopupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DialogPopupState,
	HTMLDivElement
> {
	/**
	 * Determines the element to focus when the dialog is opened.
	 * By default, focus moves to the first tabbable element inside the popup, except when the
	 * dialog is opened by touch — then the popup itself is focused to avoid opening the virtual
	 * keyboard.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, `null` to fall back to the
	 *   default behavior, or `false`/`undefined` to do nothing.
	 */
	initialFocus?: FocusTarget;
	/**
	 * Determines the element to focus when the dialog is closed.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, `null` to fall back to the
	 *   default behavior, or `false`/`undefined` to do nothing.
	 */
	finalFocus?: FocusTarget;
}

/** The props of Dialog.Backdrop. */
export interface DialogBackdropProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DialogBackdropState,
	HTMLDivElement
> {
	/**
	 * Whether the backdrop is forced to render even when nested.
	 * @default false
	 */
	forceRender?: boolean | undefined;
}

/** The props of Dialog.Viewport. */
export interface DialogViewportProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DialogViewportState,
	HTMLDivElement
> {}

/** The props of Dialog.Title. */
export interface DialogTitleProps extends SohedraComponentProps<
	HTMLAttributes<HTMLHeadingElement>,
	DialogTitleState,
	HTMLHeadingElement
> {}

/** The props of Dialog.Description. */
export interface DialogDescriptionProps extends SohedraComponentProps<
	HTMLAttributes<HTMLParagraphElement>,
	DialogDescriptionState,
	HTMLParagraphElement
> {}

export interface DialogCloseProps
	extends
		NativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, DialogCloseState, HTMLButtonElement> {
	/** Whether the button should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}
