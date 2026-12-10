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
import type { Component, ComponentInternals, SvelteComponent } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type {
	ConstructorOptions,
	NonNativeButtonProps,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";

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
export type AccordionRootChangeEventDetails = PlatformAccordionRootChangeEventDetails<WebTypes>;
/** The details of an item's open change: why and how it happened, and `cancel()` to refuse it. */
export type AccordionItemChangeEventDetails = PlatformAccordionItemChangeEventDetails<WebTypes>;

/** The props of Accordion.Root. */
export interface AccordionRootProps<Value = unknown> extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	AccordionRootState<Value>,
	HTMLDivElement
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
	 * Allows the browser's built-in page search to find and expand the panel contents.
	 *
	 * Overrides the `keepMounted` prop and uses `hidden="until-found"`
	 * to hide the element without removing it from the DOM.
	 * @default false
	 */
	hiddenUntilFound?: boolean | undefined;
	/**
	 * Whether to keep the element in the DOM while the panel is closed.
	 * This prop is ignored when `hiddenUntilFound` is used.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	/**
	 * Deprecated following the [APG guidance update](https://github.com/w3c/aria-practices/pull/3434)
	 * to remove roving focus.
	 *
	 * This prop no longer affects keyboard focus behavior.
	 * @deprecated
	 */
	loopFocus?: boolean | undefined;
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

/** Accordion.Root as a component type, generic over its items' values. */
/** Accordion.Root, generic over its items' values. */
export interface AccordionRootComponent {
	new <Value = unknown>(
		options: ConstructorOptions<AccordionRootProps<Value>>,
	): SvelteComponent<AccordionRootProps<Value>> & { $$bindings?: "value" | "ref" };
	<Value = unknown>(
		this: void,
		internals: ComponentInternals,
		props: AccordionRootProps<Value>,
	): ReturnType<Component<AccordionRootProps<Value>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "value" | "ref";
}

/** The props of Accordion.Item. */
export interface AccordionItemProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	AccordionItemState,
	HTMLDivElement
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
	HTMLAttributes<HTMLHeadingElement>,
	AccordionHeaderState,
	HTMLHeadingElement
> {}

/** The props of Accordion.Trigger. */
export interface AccordionTriggerProps
	extends
		NonNativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, AccordionTriggerState, HTMLButtonElement> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the
	 * `render` snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
}

/** The props of Accordion.Panel. */
export interface AccordionPanelProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	AccordionPanelState,
	HTMLDivElement
> {
	/**
	 * Allows the browser's built-in page search to find and expand the panel contents.
	 *
	 * Overrides the `keepMounted` prop and uses `hidden="until-found"`
	 * to hide the element without removing it from the DOM.
	 * @default false
	 */
	hiddenUntilFound?: boolean | undefined;
	/**
	 * Whether to keep the element in the DOM while the panel is closed.
	 * This prop is ignored when `hiddenUntilFound` is used.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}
