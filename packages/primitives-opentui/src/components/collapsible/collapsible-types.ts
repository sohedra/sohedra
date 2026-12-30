import type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventDetails as PlatformCollapsibleRootChangeEventDetails,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
} from "@sohedra/primitives-core/collapsible";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { OpenTUITypes, Props, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type CollapsibleRootChangeEventDetails =
	PlatformCollapsibleRootChangeEventDetails<OpenTUITypes>;

/** The props of Collapsible.Root. */
export interface CollapsibleRootProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	CollapsibleRootState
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

/** The props of Collapsible.Trigger. A terminal has no native button (`nativeButton`). */
export interface CollapsibleTriggerProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	CollapsibleTriggerState
> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Collapsible.Panel. A terminal has no find-in-page (`hiddenUntilFound`). */
export interface CollapsiblePanelProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	CollapsiblePanelState
> {
	/**
	 * Whether to keep the element mounted while the panel is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** What `useCollapsibleToggle` returns. */
export interface CollapsibleToggle {
	/** For the trigger's element, before the user's props. */
	readonly props: Props;
	/** `Part`'s `after`: the button props that must stay. */
	readonly after: (merged: Props) => Props;
}
