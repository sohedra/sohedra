// Menu's contexts: defined here, and typed for the terminal. Core never reads a context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type { MenuRootView } from "@sohedra/primitives-core/menu";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The menu a part sits in: Menu.Root sets its store. */
export const MenuRootContext = defineContext<MenuRootView<OpenTUITypes>>("Menu.Root");

/** The Positioner a part sits in: Menu.Positioner sets its measured state. */
export const MenuPositionerContext =
	defineContext<PositionerStore<OpenTUITypes>>("Menu.Positioner");

/** The Portal a part sits in: Menu.Portal sets its store. */
export const MenuPortalContext = defineContext<PopupPortalStore<OpenTUITypes>>("Menu.Portal");
