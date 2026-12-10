import type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventDetails as PlatformCollapsibleRootChangeEventDetails,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
} from "@sohedra/primitives-core/collapsible";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type {
	NonNativeButtonProps,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";

export type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type CollapsibleRootChangeEventDetails = PlatformCollapsibleRootChangeEventDetails<WebTypes>;

/** The props of Collapsible.Root. */
export interface CollapsibleRootProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	CollapsibleRootState,
	HTMLDivElement
> {
	/**
	 * Whether the collapsible panel is currently open (`bind:open`).
	 *
	 * To render an uncontrolled collapsible, use the `defaultOpen` prop instead.
	 */
	open?: boolean | undefined;
	/**
	 * Whether the collapsible panel is initially open.
	 *
	 * To render a controlled collapsible, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Event handler called when the panel is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Collapsible.Trigger. */
export interface CollapsibleTriggerProps
	extends
		NonNativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, CollapsibleTriggerState, HTMLButtonElement> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the
	 * `render` snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
}

/** The props of Collapsible.Panel. */
export interface CollapsiblePanelProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	CollapsiblePanelState,
	HTMLDivElement
> {
	/**
	 * Allows the browser's built-in page search to find and expand the panel contents.
	 *
	 * Overrides the `keepMounted` prop and uses `hidden="until-found"`
	 * to hide the element without removing it from the DOM.
	 *
	 * @default false
	 */
	hiddenUntilFound?: boolean | undefined;
	/**
	 * Whether to keep the element in the DOM while the panel is hidden.
	 * This prop is ignored when `hiddenUntilFound` is used.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}
