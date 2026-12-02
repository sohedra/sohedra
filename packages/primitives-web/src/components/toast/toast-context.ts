// Toast's contexts: defined here, on the web, and typed for the web. Core never reads a context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type {
	ToastPositionerStore,
	ToastRootStore,
	ToastStore,
} from "@sohedra/primitives-core/toast";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The toasts of the enclosing Toast.Provider: it sets its store. */
export const ToastProviderContext = defineContext<ToastStore<WebTypes>>("Toast.Provider");

/** The toast a part sits in: Toast.Root sets its store. */
export const ToastRootContext = defineContext<ToastRootStore<WebTypes>>("Toast.Root");

/** The anchored toast a part sits in: Toast.Positioner sets its store. */
export const ToastPositionerContext =
	defineContext<ToastPositionerStore<WebTypes>>("Toast.Positioner");
