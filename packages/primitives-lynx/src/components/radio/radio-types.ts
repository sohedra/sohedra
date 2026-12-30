import type { RadioIndicatorState, RadioRootState } from "@sohedra/primitives-core/radio";
import type { LynxElements } from "@sohedra/svelte-lynx";
import type { Component, ComponentConstructorOptions, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { RadioIndicatorState, RadioRootState };

/** The props of Radio.Root. Lynx has no hidden input (`inputRef`) and no native button (`nativeButton`). */
export interface RadioRootProps<Value = unknown> extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	RadioRootState
> {
	/** The unique identifying value of the radio in a group. */
	value: Value;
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
}

/** Radio.Root as a component type, generic over its value. */
export interface RadioRootComponent {
	new <Value = unknown>(
		options: ComponentConstructorOptions<RadioRootProps<Value>>,
	): SvelteComponent<RadioRootProps<Value>> & { $$bindings?: "ref" };
	<Value = unknown>(
		internals: unknown,
		props: RadioRootProps<Value>,
	): ReturnType<Component<RadioRootProps<Value>>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref";
}

/** The props of Radio.Indicator. */
export interface RadioIndicatorProps extends SohedraComponentProps<
	LynxElements["view"],
	RadioIndicatorState
> {
	/**
	 * Whether to keep the element mounted when the radio button is inactive.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}
