// A promise toast: it follows a promise through its phases by calling the provider's store.
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { resolvePromiseOptions } from "./toast-rules.js";
import type {
	ToastManagerAddOptions,
	ToastManagerPromiseOptions,
	ToastUpdate,
} from "./toast-types.js";

/** What a promise toast calls on the provider's store. */
export interface ToastPromiseView<T extends PlatformTypes> {
	/** Adds the loading toast; returns its id. */
	addToast<Data extends object>(toast: ToastManagerAddOptions<Data, T>): string;
	/** Turns the loading toast into a success or error toast. */
	updateToast<Data extends object>(id: string, updates: ToastUpdate<Data, T>): void;
}

/**
 * Shows a loading toast that becomes a success or error toast when `promise` settles. Returns the
 * promise with the toast's handling attached (it rejects as `promise` does); a toast manager's
 * `setPromise` option gets that promise too.
 */
export function trackToastPromise<Value, Data extends object, T extends PlatformTypes>(
	provider: ToastPromiseView<T>,
	promise: Promise<Value>,
	options: ToastManagerPromiseOptions<Value, Data, T>,
): Promise<Value> {
	const id = provider.addToast({ ...resolvePromiseOptions(options.loading), type: "loading" });
	const handled = promise
		.then((result: Value) => {
			const success = resolvePromiseOptions(options.success, result);
			provider.updateToast(id, { ...success, type: "success", timeout: success.timeout });
			return result;
		})
		.catch((error: unknown) => {
			const failure = resolvePromiseOptions(options.error, error);
			provider.updateToast(id, { ...failure, type: "error", timeout: failure.timeout });
			return Promise.reject(error);
		});
	const withSetter = options as { setPromise?: (promise: Promise<Value>) => void };
	if (Object.prototype.hasOwnProperty.call(options, "setPromise")) {
		withSetter.setPromise?.(handled);
	}
	return handled;
}
