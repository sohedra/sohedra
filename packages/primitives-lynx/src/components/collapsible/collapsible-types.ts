import type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventDetails as PlatformCollapsibleRootChangeEventDetails,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
} from "@sohedra/primitives-core/collapsible";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { LynxTypes, Props, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type CollapsibleRootChangeEventDetails =
	PlatformCollapsibleRootChangeEventDetails<LynxTypes>;

/** The props of Collapsible.Root. */
export interface CollapsibleRootProps extends SohedraComponentProps<
	LynxElements["view"],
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

/**
 * The props of Collapsible.Trigger. Lynx has no native button (`nativeButton`), and no way to tell a screen
 * reader that the panel is open.
 */
export interface CollapsibleTriggerProps extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	CollapsibleTriggerState
> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/**
 * The props of Collapsible.Panel. Lynx has no find-in-page (`hiddenUntilFound`). Its content sits in a view
 * of its own, whose size the panel's variables hold: give padding and a layout to a view inside, as
 * the variables don't count the panel's own.
 */
export interface CollapsiblePanelProps extends SohedraComponentProps<
	LynxElements["view"],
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

/** The names of the CSS variables a panel's size is written to: each component's own. */
export interface CollapsiblePanelSizeVariables {
	readonly height: string;
	readonly width: string;
}

/** What `useCollapsiblePanelMotion` returns. */
export interface CollapsiblePanelMotion {
	/** For the panel's element: its size variables and what waits for its animations. */
	readonly props: Props;
	/** `Part`'s `after`. */
	readonly after: Props | undefined;
	/** For the view around the panel's content, which keeps its size while the panel is clamped. */
	readonly content: Pick<LynxElements["view"], "style" | "onlayoutchange">;
}
