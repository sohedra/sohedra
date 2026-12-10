// Menubar's context: defined here, on the web, and typed for the web. Its menus and triggers read
// it to join the menubar.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { MenubarView, MenuKeyRelay } from "@sohedra/primitives-core/menu";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The menubar a part sits in: Menubar sets its store. */
export const MenubarContext = defineContext<MenubarView<WebTypes>>("Menubar");

/**
 * The menubar's own key handling, which its triggers give their menus: a menu's popup is portalled
 * out of the menubar, so an arrow toward the next trigger wouldn't reach it.
 */
export const MenubarKeyRelayContext = defineContext<MenuKeyRelay<WebTypes>>("Menubar");
