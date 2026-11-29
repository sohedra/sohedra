import type { RadioIndicatorState, RadioRootState } from "@sohedra/primitives-core/radio";
import type { Component, ComponentInternals, SvelteComponent } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import type {
	ConstructorOptions,
	NonNativeButtonProps,
	SohedraComponentProps,
} from "../../foundation/kernel/index.js";

export type { RadioIndicatorState, RadioRootState };

/** The props of Radio.Root. */
export interface RadioRootProps<Value = unknown>
	extends
		NonNativeButtonProps,
		Omit<
			SohedraComponentProps<HTMLAttributes<HTMLSpanElement>, RadioRootState>,
			"onchange" | "value"
		> {
	/** The unique identifying value of the radio in a group. */
	value: Value;
	/**
	 * The id of the hidden input element.
	 *
	 * When `nativeButton` is `true`, the id is applied to the root element.
	 */
	id?: string | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the user must choose a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the user should be unable to select the radio button.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/** The hidden `<input>` element (`bind:inputRef`). */
	inputRef?: HTMLInputElement | null | undefined;
}

/** Radio.Root as a component type, generic over its value. */
export interface RadioRootComponent {
	new <Value = unknown>(
		options: ConstructorOptions<RadioRootProps<Value>>,
	): SvelteComponent<RadioRootProps<Value>> & { $$bindings?: "inputRef" | "ref" };
	<Value = unknown>(
		this: void,
		internals: ComponentInternals,
		props: RadioRootProps<Value>,
	): ReturnType<Component<RadioRootProps<Value>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "inputRef" | "ref";
}

/** The props of Radio.Indicator. */
export interface RadioIndicatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	RadioIndicatorState,
	HTMLSpanElement
> {
	/**
	 * Whether to keep the HTML element in the DOM when the radio button is inactive.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}
