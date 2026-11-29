import type {
	ToggleChangeEventDetails as PlatformToggleChangeEventDetails,
	ToggleChangeEventReason,
	ToggleState,
} from "@sohedra/primitives-core/toggle";
import type { Component, ComponentInternals, SvelteComponent } from "svelte";
import type { HTMLButtonAttributes } from "svelte/elements";

import type {
	ConstructorOptions,
	NativeButtonProps,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";

export type { ToggleChangeEventReason, ToggleState };

/** The details of a pressed change: why and how it happened, and `cancel()` to refuse it. */
export type ToggleChangeEventDetails = PlatformToggleChangeEventDetails<WebTypes>;

/** The props of Toggle. */
export interface ToggleProps<Value extends string = string>
	extends
		NativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, ToggleState, HTMLButtonElement> {
	/**
	 * Whether the toggle button is currently pressed (`bind:pressed`).
	 *
	 * To render an uncontrolled toggle, use the `defaultPressed` prop instead.
	 */
	pressed?: boolean | undefined;
	/**
	 * Whether the toggle button is initially pressed.
	 *
	 * To render a controlled toggle, use the `pressed` prop instead.
	 * @default false
	 */
	defaultPressed?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/** Callback fired when the pressed state is changed. */
	onPressedChange?:
		| ((pressed: boolean, eventDetails: ToggleChangeEventDetails) => void)
		| undefined;
	/** A unique string that identifies the toggle when used inside a toggle group. */
	value?: Value | undefined;
}

/** Toggle as a component type, generic over its value. */
export interface ToggleComponent {
	new <Value extends string = string>(
		options: ConstructorOptions<ToggleProps<Value>>,
	): SvelteComponent<ToggleProps<Value>> & { $$bindings?: "pressed" | "ref" };
	<Value extends string = string>(
		this: void,
		internals: ComponentInternals,
		props: ToggleProps<Value>,
	): ReturnType<Component<ToggleProps<Value>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "pressed" | "ref";
}
