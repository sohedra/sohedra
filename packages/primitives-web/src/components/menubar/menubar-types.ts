// Menubar's public types on the web.
import type { MenubarOrientation, MenubarState } from "@sohedra/primitives-core/menubar";
import type { HTMLAttributes } from "svelte/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { MenubarOrientation, MenubarState };

/** The props of Menubar. */
export interface MenubarProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenubarState,
	HTMLDivElement
> {
	/**
	 * Whether the menubar is modal.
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
