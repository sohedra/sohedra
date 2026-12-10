import type { MenubarProps, MenubarState } from "./menubar-types.js";
import MenubarComponent from "./menubar.svelte";

/** The container for menus. Renders a `<div>` element. */
export const Menubar = MenubarComponent;
export declare namespace Menubar {
	export type Props = MenubarProps;
	export type State = MenubarState;
}
