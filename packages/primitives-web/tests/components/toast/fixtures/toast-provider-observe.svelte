<!-- Reads the provider's toasts in a pre-effect once `active`. -->
<script lang="ts">
	import { untrack } from "svelte";

	import { ToastProviderContext } from "#lib/components/toast/toast-context.js";

	let {
		active,
		observe,
	}: {
		active: boolean;
		observe: (toasts: { id: string; limited: boolean | undefined }[]) => void;
	} = $props();

	const store = ToastProviderContext.get("Toast.Provider");

	$effect.pre(() => {
		if (active) {
			untrack(() =>
				observe(store.toasts.map((toast) => ({ id: toast.id, limited: toast.limited }))),
			);
		}
	});
</script>
