import type {
	RadioGroupChangeEventDetails as PlatformRadioGroupChangeEventDetails,
	RadioGroupChangeEventReason,
	RadioGroupState,
} from "@sohedra/primitives-core/radio-group";
import type { Component, ComponentInternals, SvelteComponent } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import type {
	ConstructorOptions,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";

export type { RadioGroupChangeEventReason, RadioGroupState };

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type RadioGroupChangeEventDetails = PlatformRadioGroupChangeEventDetails<WebTypes>;

/** The props of RadioGroup. */
export interface RadioGroupProps<Value = unknown> extends Omit<
	SohedraComponentProps<HTMLAttributes<HTMLDivElement>, RadioGroupState, HTMLDivElement>,
	"onchange"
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
	 * Identifies the form that owns the radio inputs.
	 * Useful when the radio group is rendered outside the form.
	 */
	form?: string | undefined;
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
	 * Callback fired when the value changes: by the user, or by autofill or a script that checks a
	 * radio's hidden input and sends `input` or `change`.
	 */
	onValueChange?: ((value: Value, eventDetails: RadioGroupChangeEventDetails) => void) | undefined;
	/** The hidden input of the checked radio, else of the first enabled one (`bind:inputRef`). */
	inputRef?: HTMLInputElement | null | undefined;
}

/** RadioGroup as a component type, generic over its value. */
export interface RadioGroupComponent {
	new <Value = unknown>(
		options: ConstructorOptions<RadioGroupProps<Value>>,
	): SvelteComponent<RadioGroupProps<Value>> & { $$bindings?: "value" | "inputRef" | "ref" };
	<Value = unknown>(
		this: void,
		internals: ComponentInternals,
		props: RadioGroupProps<Value>,
	): ReturnType<Component<RadioGroupProps<Value>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "value" | "inputRef" | "ref";
}
