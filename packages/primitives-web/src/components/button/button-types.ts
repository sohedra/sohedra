import type { ButtonState } from "@sohedra/primitives-core/button";
import type { HTMLButtonAttributes } from "svelte/elements";

import type { NativeButtonProps, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { ButtonState };

/** The props of Button. */
export interface ButtonProps
	extends NativeButtonProps, SohedraComponentProps<HTMLButtonAttributes, ButtonState> {
	/**
	 * Whether the button should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the button should be focusable when disabled.
	 * @default false
	 */
	focusableWhenDisabled?: boolean | undefined;
}
