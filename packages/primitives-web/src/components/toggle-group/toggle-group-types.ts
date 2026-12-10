import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import type {
	ToggleGroupChangeEventDetails as PlatformToggleGroupChangeEventDetails,
	ToggleGroupChangeEventReason,
	ToggleGroupState,
} from "@sohedra/primitives-core/toggle-group";
import type { Component, ComponentInternals, SvelteComponent } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import type {
	ConstructorOptions,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";

export type { ToggleGroupChangeEventReason, ToggleGroupState };

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type ToggleGroupChangeEventDetails = PlatformToggleGroupChangeEventDetails<WebTypes>;

/** The props of ToggleGroup. */
export interface ToggleGroupProps<Value extends string = string> extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	ToggleGroupState,
	HTMLDivElement
> {
	/**
	 * The pressed state of the toggle group represented by an array of the values of all pressed
	 * toggle buttons (`bind:value`).
	 *
	 * To render an uncontrolled toggle group, use the `defaultValue` prop instead.
	 */
	value?: readonly Value[] | undefined;
	/**
	 * The pressed state of the toggle group represented by an array of the values of all pressed
	 * toggle buttons.
	 *
	 * To render a controlled toggle group, use the `value` prop instead.
	 */
	defaultValue?: readonly Value[] | undefined;
	/** Callback fired when the pressed states of the toggle group changes. */
	onValueChange?:
		| ((groupValue: Value[], eventDetails: ToggleGroupChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the toggle group should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The orientation of the toggle group.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item when the end of the list is reached
	 * while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
	/**
	 * When `false` only one item in the group can be pressed. If any item in the group becomes
	 * pressed, the others will become unpressed. When `true` multiple items can be pressed.
	 * @default false
	 */
	multiple?: boolean | undefined;
}

/** ToggleGroup as a component type, generic over its values. */
export interface ToggleGroupComponent {
	new <Value extends string = string>(
		options: ConstructorOptions<ToggleGroupProps<Value>>,
	): SvelteComponent<ToggleGroupProps<Value>> & { $$bindings?: "value" | "ref" };
	<Value extends string = string>(
		this: void,
		internals: ComponentInternals,
		props: ToggleGroupProps<Value>,
	): ReturnType<Component<ToggleGroupProps<Value>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "value" | "ref";
}
