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
import type { LynxElements } from "@sohedra/svelte-lynx";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { FocusTarget } from "../../foundation/focus/index.js";
import type { LynxTypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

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
export type DialogRootChangeEventDetails = PlatformDialogRootChangeEventDetails<LynxTypes>;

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
	 * - `true`: a screen reader stays in the dialog, and what is below it takes no tap.
	 * - `false`: the rest of the app can still be used.
	 * - `'trap-focus'`: a screen reader stays in the dialog, and what is below it still takes taps.
	 *
	 * When `modal` is `true` or `'trap-focus'`, render `<Dialog.Close>` inside `<Dialog.Popup>`
	 * so a screen reader has a way out.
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
	 * completes closing on its own.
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
		options: ComponentConstructorOptions<DialogRootProps<Payload>>,
	): SvelteComponent<DialogRootProps<Payload>> & { $$bindings?: "open" } & DialogRootActions;
	<Payload = unknown>(
		internals: unknown,
		props: DialogRootProps<Payload>,
	): ReturnType<Component<DialogRootProps<Payload>, DialogRootActions>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open";
}

/** Dialog.Trigger as a component type, generic over the payload. */
export interface DialogTriggerComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<DialogTriggerProps<Payload>>,
	): SvelteComponent<DialogTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		internals: unknown,
		props: DialogTriggerProps<Payload>,
	): ReturnType<Component<DialogTriggerProps<Payload>>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref";
}

/** The props of Dialog.Trigger. */
export interface DialogTriggerProps<Payload = unknown> extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	DialogTriggerState
> {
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
	LynxElements["view"],
	DialogPortalState
> {
	/**
	 * Whether to keep the portal mounted while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/**
 * The props of Dialog.Popup. Put it in a Dialog.Viewport to center it: on a phone, the layer behind
 * it is larger than the screen.
 */
export interface DialogPopupProps extends SohedraComponentProps<
	LynxElements["view"],
	DialogPopupState
> {
	/**
	 * Determines the element to focus when the dialog is opened.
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
	 * Determines the element to focus when the dialog is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`touch`, or `mouse` or `keyboard` on a desktop).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	finalFocus?: FocusTarget | undefined;
}

/** The props of Dialog.Backdrop. */
export interface DialogBackdropProps extends SohedraComponentProps<
	LynxElements["view"],
	DialogBackdropState
> {
	/**
	 * Whether the backdrop is forced to render even when nested.
	 * @default false
	 */
	forceRender?: boolean | undefined;
}

/**
 * The props of Dialog.Viewport. It covers the page: give it a layout that places the Popup. A press on
 * it is a press outside the dialog.
 */
export interface DialogViewportProps extends SohedraComponentProps<
	LynxElements["view"],
	DialogViewportState
> {}

/** The props of Dialog.Title. */
export interface DialogTitleProps extends SohedraComponentProps<
	LynxElements["view"],
	DialogTitleState
> {}

/** The props of Dialog.Description. */
export interface DialogDescriptionProps extends SohedraComponentProps<
	LynxElements["view"],
	DialogDescriptionState
> {}

export interface DialogCloseProps extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	DialogCloseState
> {
	/** Whether the button should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}
