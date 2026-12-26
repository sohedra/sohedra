import type { ButtonState } from "@sohedra/primitives-core/button";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { ButtonState };

/** The props of Button. `onPress` hears its press. A terminal has no native button (`nativeButton`). */
export interface ButtonProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	ButtonState
> {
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
