// Toast's contexts: defined here, and typed for Lynx. Core never reads a context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type {
	ToastPositionerStore,
	ToastProviderStore,
	ToastRootStore,
} from "@sohedra/primitives-core/toast";

import type { LynxTypes } from "../../foundation/kernel/index.js";
import type { ToastRootMeasureView, ToastSwipe } from "./toast-types.js";

/** The toasts of the enclosing Toast.Provider: it sets its store. */
export const ToastProviderContext = defineContext<ToastProviderStore<LynxTypes>>("Toast.Provider");

/** The toast a part sits in: Toast.Root sets its store. */
export const ToastRootContext = defineContext<ToastRootStore<LynxTypes>>("Toast.Root");

/** How a toast's height reaches its Root: from Toast.Content while there is one. */
export const ToastRootMeasureContext = defineContext<ToastRootMeasureView>("Toast.Root");

/** The toast's swipe, which a button in it keeps to itself: Toast.Root sets it. */
export const ToastSwipeContext = defineContext<Pick<ToastSwipe, "ignore">>("Toast.Root");

/** The anchored toast a part sits in: Toast.Positioner sets its store. */
export const ToastPositionerContext =
	defineContext<ToastPositionerStore<LynxTypes>>("Toast.Positioner");
