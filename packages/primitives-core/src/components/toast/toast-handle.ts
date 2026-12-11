// The toast manager a user creates outside a component: the providers given it carry out its
// calls.
import { Emitter, type PlatformTypes } from "../../foundation/kernel/index.js";
import { generateToastId } from "./toast-id.js";
import type { ToastManagerEvent, ToastObject, ToastHandle } from "./toast-types.js";

/** Creates a new toast manager. */
export function createToastManager<
	Data extends object = object,
	T extends PlatformTypes = PlatformTypes,
>(): ToastHandle<Data, T> {
	const calls = new Emitter<{ call: ToastManagerEvent }>();
	const emit = (data: ToastManagerEvent) => calls.emit("call", data);

	return {
		" subscribe"(listener) {
			return calls.on("call", listener);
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
