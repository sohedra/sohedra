// Toast's contexts: defined here, on the web, and typed for the web. Core never reads a context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type {
	ToastPositionerStore,
	ToastProviderStore,
	ToastRootStore,
} from "@sohedra/primitives-core/toast";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The toasts of the enclosing Toast.Provider: it sets its store. */
export const ToastProviderContext = defineContext<ToastProviderStore<WebTypes>>("Toast.Provider");

/** The toast a part sits in: Toast.Root sets its store. */
export const ToastRootContext = defineContext<ToastRootStore<WebTypes>>("Toast.Root");

/** How Toast.Root measures its toast's height again, for Toast.Content when its content changes. */
export interface ToastRootMeasureView {
	/** Measures the toast's height again; `flush` applies it before the next frame paints. */
	remeasure(options?: { readonly flush?: boolean }): void;
}

/** The toast's height measure: Toast.Root sets it, Toast.Content calls it. */
export const ToastRootMeasureContext = defineContext<ToastRootMeasureView>("Toast.Root");

/** The anchored toast a part sits in: Toast.Positioner sets its store. */
export const ToastPositionerContext =
	defineContext<ToastPositionerStore<WebTypes>>("Toast.Positioner");
