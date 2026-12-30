// Drawer's contexts: typed for the terminal. Core never reads a context.
// Drawer is a dialog, so it also sets and reads Dialog's contexts.

import type { DrawerProviderStore, DrawerStore } from "@sohedra/primitives-core/drawer";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The drawer a part sits in: Drawer.Root sets its store. */
export const DrawerRootContext = defineContext<DrawerStore<OpenTUITypes>>("Drawer.Root");

/** The Drawer.Provider a drawer sits in: it sets its store. */
export const DrawerProviderContext = defineContext<DrawerProviderStore>("Drawer.Provider");
