import type {
	AccordionHeaderState,
	AccordionItemChangeEventDetails as PlatformAccordionItemChangeEventDetails,
	AccordionItemChangeEventReason,
	AccordionItemState,
	AccordionPanelState,
	AccordionRootChangeEventDetails as PlatformAccordionRootChangeEventDetails,
	AccordionRootChangeEventReason,
	AccordionRootState,
	AccordionTriggerState,
	AccordionValue,
} from "@sohedra/primitives-core/accordion";
import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Component, ComponentConstructorOptions, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { OpenTUITypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	AccordionHeaderState,
	AccordionItemChangeEventReason,
	AccordionItemState,
	AccordionPanelState,
	AccordionRootChangeEventReason,
	AccordionRootState,
	AccordionTriggerState,
	AccordionValue,
};

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type AccordionRootChangeEventDetails = PlatformAccordionRootChangeEventDetails<OpenTUITypes>;
/** The details of an item's open change: why and how it happened, and `cancel()` to refuse it. */
export type AccordionItemChangeEventDetails = PlatformAccordionItemChangeEventDetails<OpenTUITypes>;

/**
 * The props of Accordion.Root. A terminal has no find-in-page (`hiddenUntilFound`), nor the web's
 * deprecated `loopFocus`.
 */
export interface AccordionRootProps<Value = unknown> extends SohedraComponentProps<
	OpenTUIElements["box"],
	AccordionRootState<Value>
> {
	/**
	 * The controlled value of the item(s) that should be expanded (`bind:value`).
	 *
	 * To render an uncontrolled accordion, use the `defaultValue` prop instead.
	 */
	value?: AccordionValue<Value> | undefined;
	/**
	 * The uncontrolled value of the item(s) that should be initially expanded.
	 *
	 * To render a controlled accordion, use the `value` prop instead.
	 */
	defaultValue?: AccordionValue<Value> | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether to keep the element mounted while the panel is closed.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	/**
	 * Event handler called when an accordion item is expanded or collapsed.
	 * Provides the new value as an argument.
	 */
	onValueChange?:
		| ((value: AccordionValue<Value>, eventDetails: AccordionRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether multiple items can be open at the same time.
	 * @default false
	 */
	multiple?: boolean | undefined;
	/**
	 * Deprecated following the [APG guidance update](https://github.com/w3c/aria-practices/pull/3434)
	 * to remove roving focus.
	 *
	 * This prop no longer affects keyboard focus behavior.
	 * @default 'vertical'
	 * @deprecated
	 */
	orientation?: Orientation | undefined;
}

/** Accordion.Root, generic over its items' values. */
export interface AccordionRootComponent {
	new <Value = unknown>(
		options: ComponentConstructorOptions<AccordionRootProps<Value>>,
	): SvelteComponent<AccordionRootProps<Value>> & { $$bindings?: "value" | "ref" };
	<Value = unknown>(
		internals: unknown,
		props: AccordionRootProps<Value>,
	): ReturnType<Component<AccordionRootProps<Value>>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "value" | "ref";
}

/** The props of Accordion.Item. */
export interface AccordionItemProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	AccordionItemState
> {
	/**
	 * A unique value that identifies this accordion item.
	 * If no value is provided, a unique ID will be generated automatically.
	 * Use when controlling the accordion programmatically, or to set an initial
	 * open state.
	 */
	value?: unknown;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/** Event handler called when the panel is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: AccordionItemChangeEventDetails) => void)
		| undefined;
}

/** The props of Accordion.Header. */
export interface AccordionHeaderProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	AccordionHeaderState
> {}

/** The props of Accordion.Trigger. A terminal has no native button (`nativeButton`). */
export interface AccordionTriggerProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	AccordionTriggerState
> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Accordion.Panel. A terminal has no find-in-page (`hiddenUntilFound`). */
export interface AccordionPanelProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	AccordionPanelState
> {
	/**
	 * Whether to keep the element mounted while the panel is closed.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}
