<!-- A Provider with the given `timeout` and `limit` around a child adding `toasts` and, with `observe`, a later reader. -->
<script lang="ts">
	import { Toast, type ToastManagerAddOptions } from "#lib/components/toast/index.js";

	import ProviderAddToasts from "./toast-provider-add.svelte";
	import ProviderObserveToasts from "./toast-provider-observe.svelte";

	let {
		timeout,
		limit,
		active = false,
		toasts,
		observe,
	}: {
		timeout?: number;
		limit?: number;
		active?: boolean;
		toasts: ToastManagerAddOptions<object>[];
		observe?: (toasts: { id: string; limited: boolean | undefined }[]) => void;
	} = $props();
</script>

<Toast.Provider {timeout} {limit}>
	<ProviderAddToasts {active} {toasts} />
	{#if observe}
		<ProviderObserveToasts {active} {observe} />
	{/if}
</Toast.Provider>
