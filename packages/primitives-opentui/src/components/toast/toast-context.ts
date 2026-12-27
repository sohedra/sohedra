// Toast's contexts: defined here, and typed for the terminal. Core never reads a context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type {
	ToastPositionerStore,
	ToastProviderStore,
	ToastRootStore,
} from "@sohedra/primitives-core/toast";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The toasts of the enclosing Toast.Provider: it sets its store. */
export const ToastProviderContext =
	defineContext<ToastProviderStore<OpenTUITypes>>("Toast.Provider");

/** The toast a part sits in: Toast.Root sets its store. */
export const ToastRootContext = defineContext<ToastRootStore<OpenTUITypes>>("Toast.Root");

/** The anchored toast a part sits in: Toast.Positioner sets its store. */
export const ToastPositionerContext =
	defineContext<ToastPositionerStore<OpenTUITypes>>("Toast.Positioner");

/** Whether a part sits in a Toast.Portal, which sets it. */
export const ToastPortalContext = defineContext<boolean>("Toast.Portal", { fallback: false });
