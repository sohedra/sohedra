// Menubar's public types in the terminal.
import type { MenubarOrientation, MenubarState } from "@sohedra/primitives-core/menubar";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { MenubarOrientation, MenubarState };

/** The props of Menubar. */
export interface MenubarProps extends SohedraComponentProps<OpenTUIElements["box"], MenubarState> {
	/**
	 * Whether what is below an open menu takes no press. The menubar itself still does.
	 * @default true
	 */
	modal?: boolean | undefined;
	/**
	 * Whether the whole menubar is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The orientation of the menubar.
	 * @default 'horizontal'
	 */
	orientation?: MenubarOrientation | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item when the end of the list is reached
	 * while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
}
