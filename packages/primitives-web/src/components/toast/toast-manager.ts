// The toast manager's two public entries: one created outside components, which a Toast.Provider
// is given, and the provider's own toasts read inside it.
import { createToastManager as createToastHandle } from "@sohedra/primitives-core/toast";

import { ToastProviderContext } from "./toast-context.js";
import { toastFocusSource } from "./toast-focus.js";
import type { ToastManager, ToastObject, UseToastManagerReturnValue } from "./toast-types.js";

/** Creates a new toast manager. */
export function createToastManager<
	// oxlint-disable-next-line typescript/no-explicit-any -- any data, unless a type is given
	Data extends object = any,
>(): ToastManager<Data> {
	// Boundary: core's handle is typed with core's toast object; the web's narrows its content.
	return createToastHandle() as unknown as ToastManager<Data>;
}

/**
 * Returns the array of toasts and methods to manage them. Call it during a component's init
 * inside Toast.Provider; `toasts` is reactive.
 */
export function useToastManager<
	// oxlint-disable-next-line typescript/no-explicit-any -- any data, unless a type is given
	Data extends object = any,
>(): UseToastManagerReturnValue<Data> {
	const store = ToastProviderContext.get("useToastManager");
	// Boundary: the store's methods take core's toast object; the web's narrows its content.
	return {
		get toasts() {
			return store.toasts as unknown as ToastObject<Data>[];
		},
		add: store.addToast,
		close: (toastId?: string) => store.closeToast(toastId, toastFocusSource(store)),
		update: store.updateToast,
		promise: store.promiseToast,
	} as unknown as UseToastManagerReturnValue<Data>;
}
