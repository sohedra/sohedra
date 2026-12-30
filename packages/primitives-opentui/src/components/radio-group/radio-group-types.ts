import type {
	RadioGroupChangeEventDetails as PlatformRadioGroupChangeEventDetails,
	RadioGroupChangeEventReason,
	RadioGroupState,
} from "@sohedra/primitives-core/radio-group";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Component, ComponentConstructorOptions, SvelteComponent } from "svelte";

import type { OpenTUITypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { RadioGroupChangeEventReason, RadioGroupState };

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type RadioGroupChangeEventDetails = PlatformRadioGroupChangeEventDetails<OpenTUITypes>;

/**
 * The props of RadioGroup. A terminal submits nothing by itself, so what feeds a native submit is left out:
 * `form` and `inputRef`.
 */
export interface RadioGroupProps<Value = unknown> extends SohedraComponentProps<
	OpenTUIElements["box"],
	RadioGroupState
> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the user should be unable to select a different radio button in the group.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Whether the user must choose a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/** Identifies the field when a form is submitted. */
	name?: string | undefined;
	/**
	 * The value of the radio item that should be currently selected (`bind:value`).
	 *
	 * To render an uncontrolled radio group, use the `defaultValue` prop instead.
	 *
	 * An object value held in your own `$state` should be `$state.raw` (or use a primitive key):
	 * `$state` proxies an object, and the proxy is not `===` to the object a radio compares with.
	 */
	value?: Value | null | undefined;
	/**
	 * The uncontrolled value of the radio button that should be initially selected.
	 *
	 * To render a controlled radio group, use the `value` prop instead.
	 */
	defaultValue?: Value | undefined;
	/**
	 * Callback fired when the value changes.
	 */
	onValueChange?: ((value: Value, eventDetails: RadioGroupChangeEventDetails) => void) | undefined;
}

/** RadioGroup as a component type, generic over its value. */
export interface RadioGroupComponent {
	new <Value = unknown>(
		options: ComponentConstructorOptions<RadioGroupProps<Value>>,
	): SvelteComponent<RadioGroupProps<Value>> & { $$bindings?: "value" | "ref" };
	<Value = unknown>(
		internals: unknown,
		props: RadioGroupProps<Value>,
	): ReturnType<Component<RadioGroupProps<Value>>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "value" | "ref";
}
