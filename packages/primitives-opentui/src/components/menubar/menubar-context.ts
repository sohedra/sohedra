// Menubar's context: defined here, and typed for the terminal. Its menus and triggers read
// it to join the menubar.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { MenubarView, MenuKeyRelay } from "@sohedra/primitives-core/menu";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The menubar a part sits in: Menubar sets its store. */
export const MenubarContext = defineContext<MenubarView<OpenTUITypes>>("Menubar");

/**
 * The menubar's own key handling, which its triggers give their menus: keys
 * reach only what has focus, so an arrow toward the next trigger wouldn't reach it.
 */
export const MenubarKeyRelayContext = defineContext<MenuKeyRelay<OpenTUITypes>>("Menubar");
