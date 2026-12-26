import type { ButtonState } from "@sohedra/primitives-core/button";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { ButtonState };

/** The props of Button. `ontap` hears its press. Lynx has no native button (`nativeButton`). */
export interface ButtonProps extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	ButtonState
> {
	/**
	 * What a press does to the Form around the button, after `ontap`: submits it, or puts its controls
	 * back to their defaults.
	 * @default 'button'
	 */
	type?: "button" | "submit" | "reset" | undefined;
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
