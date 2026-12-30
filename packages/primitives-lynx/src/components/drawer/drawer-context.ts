// Drawer's contexts: typed for Lynx. Core never reads a context.
// Drawer is a dialog, so it also sets and reads Dialog's contexts.

import type { DrawerProviderStore, DrawerStore } from "@sohedra/primitives-core/drawer";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { LynxTypes } from "../../foundation/kernel/index.js";
import type { DrawerSwipe } from "./drawer-types.js";

/** The drawer a part sits in: Drawer.Root sets its store. */
export const DrawerRootContext = defineContext<DrawerStore<LynxTypes>>("Drawer.Root");

/** The Drawer.Provider a drawer sits in: it sets its store. */
export const DrawerProviderContext = defineContext<DrawerProviderStore>("Drawer.Provider");

/** The drawer's swipe: Drawer.Root sets it, for its Viewport, Popup and Backdrop. */
export const DrawerSwipeContext = defineContext<DrawerSwipe>("Drawer.Root");

/** Whether a Popup is in a Drawer.Viewport, which hears its swipe. */
export const DrawerViewportContext = defineContext<boolean>("Drawer.Viewport", { fallback: false });
