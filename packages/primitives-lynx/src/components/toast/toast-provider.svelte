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
	import { ToastProviderStore } from "@sohedra/primitives-core/toast";

	import { isShown, lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
	import { ToastProviderContext } from "./toast-context.js";
	import type { ToastProviderProps } from "./toast-types.js";

	// 1. Props
	let { children, timeout = 5000, limit = 3, toastManager }: ToastProviderProps = $props();

	// 2. Store and context
	const provider = new ToastProviderStore<LynxTypes>(() => ({ timeout, limit }), {
		platform: lynxPlatform,
		returnFocus(element) {
			if (!isShown(element)) return false;
			// Where focus lands is known later: a phone refuses it to one that takes none.
			lynxPlatform.focus.focus(element);
			return true;
		},
	});
	provider.connect();
	ToastProviderContext.set(provider);

	// 4. Own wiring
	/** Carries out one call of the toast manager on the provider's toasts. */
	function onManagerEvent(action: string, event: ManagerEventOptions) {
		const id = event.id;
		// Boundary: a manager event's options are the call's own arguments, typed `object`.
		if (action === "promise" && event.promise) {
			provider.promiseToast(event.promise, event as never);
		} else if (action === "update" && id) {
			provider.updateToast(id, event.updates as never);
		} else if (action === "close") {
			provider.closeToast(id);
		} else {
			provider.addToast(event as never);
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
