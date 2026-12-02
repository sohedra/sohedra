<!--
  @component
  Provides a context for creating and managing toasts. Renders no element.
-->
<script module lang="ts">
	/** The fields of a toast manager event the provider reads. */
	interface ManagerEventOptions {
		readonly id?: string;
		readonly promise?: Promise<unknown>;
		readonly updates?: unknown;
	}
</script>

<script lang="ts">
	import { ToastStore } from "@sohedra/primitives-core/toast";

	import { webPlatform, type WebTypes } from "../../foundation/kernel/index.js";
	import { ToastProviderContext } from "./toast-context.js";
	import { toastFocusSource } from "./toast-focus.js";
	import type { ToastProviderProps } from "./toast-types.js";

	// 1. Props
	let { children, timeout = 5000, limit = 3, toastManager }: ToastProviderProps = $props();

	// 2. Store and context
	const toasts = new ToastStore<WebTypes>(() => ({ timeout, limit }), { platform: webPlatform });
	toasts.connect();
	ToastProviderContext.set(toasts);

	// 4. Own wiring
	// A timeout's close reads where focus is from the document.
	toasts.setFocusFacts(() => toastFocusSource(toasts));

	/** Carries out one call of the toast manager on the provider's toasts. */
	function onManagerEvent(action: string, event: ManagerEventOptions) {
		const id = event.id;
		// Boundary: a manager event's options are the call's own arguments, typed `object`.
		if (action === "promise" && event.promise) {
			toasts.promiseToast(event.promise, event as never);
		} else if (action === "update" && id) {
			toasts.updateToast(id, event.updates as never);
		} else if (action === "close") {
			toasts.closeToast(id, toastFocusSource(toasts));
		} else {
			toasts.addToast(event as never);
		}
	}

	// Subscribes to the toast manager while the provider has one.
	$effect(() => {
		const manager = toastManager;
		if (!manager) {
			return;
		}
		return manager[" subscribe"](({ action, options }) =>
			onManagerEvent(action, options as ManagerEventOptions),
		);
	});
</script>

{@render children?.()}
