// Drawer's contexts: defined here, on the web, and typed for the web. Core never reads a context.
// Drawer is a dialog, so it also sets and reads Dialog's contexts.

import type { DrawerProviderStore, DrawerStore } from "@sohedra/primitives-core/drawer";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The touch handlers Drawer.Viewport forwards its touches to. */
export interface DrawerVirtualKeyboard {
	onTouchStart(event: TouchEvent): void;
	/** Fed from the Viewport's capture listener, so it runs even when the swipe claims the move. */
	onTouchMove(event: TouchEvent): void;
	onTouchEnd(event: TouchEvent): void;
	onTouchCancel(): void;
}

/** The drawer a part sits in: Drawer.Root sets its store. */
export const DrawerRootContext = defineContext<DrawerStore<WebTypes>>("Drawer.Root");

/** The Drawer.Provider a drawer sits in: it sets its store. */
export const DrawerProviderContext = defineContext<DrawerProviderStore>("Drawer.Provider");

/** Drawer.VirtualKeyboardProvider's touch handlers, which Drawer.Viewport forwards its touches to. */
export const DrawerVirtualKeyboardContext = defineContext<DrawerVirtualKeyboard>(
	"Drawer.VirtualKeyboardProvider",
);

/** Set by Drawer.Viewport: its Popup runs the Viewport's swipe. `false` outside one. */
export const DrawerViewportContext = defineContext<boolean>("Drawer.Viewport", { fallback: false });
