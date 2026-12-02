// The toast manager a user creates outside a component: the providers given it carry out its
// calls.
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { generateToastId } from "./toast-id.js";
import type {
	ToastManagerAddOptions,
	ToastManagerEvent,
	ToastManagerPromiseOptions,
	ToastObject,
	ToastUpdate,
} from "./toast-types.js";

/** A toast manager for use outside components: the providers given it carry out its calls. */
export interface ToastHandle<
	Data extends object = object,
	T extends PlatformTypes = PlatformTypes,
> {
	/** Private apart from Toast.Provider, which subscribes to carry out the calls. */
	" subscribe": (listener: (data: ToastManagerEvent) => void) => () => void;
	/** Adds a toast; returns its id. */
	add: <D extends Data = Data>(options: ToastManagerAddOptions<D, T>) => string;
	/** Closes a toast, or every toast without `id`. */
	close: (id?: string) => void;
	/** Updates a toast. */
	update: <D extends Data = Data>(id: string, updates: ToastUpdate<D, T>) => void;
	/** Shows a toast that follows a promise; returns the promise with its handling attached. */
	promise: <Value, D extends Data = Data>(
		promiseValue: Promise<Value>,
		options: ToastManagerPromiseOptions<Value, D, T>,
	) => Promise<Value>;
}

/** Creates a new toast manager. */
export function createToastManager<
	Data extends object = object,
	T extends PlatformTypes = PlatformTypes,
>(): ToastHandle<Data, T> {
	const listeners = new Set<(data: ToastManagerEvent) => void>();

	function emit(data: ToastManagerEvent) {
		listeners.forEach((listener) => listener(data));
	}

	return {
		" subscribe"(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		add(options) {
			const id = options.id || generateToastId();
			const toast: ToastObject<object, T> = { ...options, id, transitionStatus: "starting" };
			emit({ action: "add", options: toast });
			return id;
		},
		close(id) {
			emit({ action: "close", options: { id } });
		},
		update(id, updates) {
			emit({ action: "update", options: { id, updates } });
		},
		promise<Value>(promiseValue: Promise<Value>, options: object) {
			let handled = promiseValue;
			emit({
				action: "promise",
				options: {
					...options,
					promise: promiseValue,
					setPromise(promise: Promise<Value>) {
						handled = promise;
					},
				},
			});
			return handled;
		},
	};
}
