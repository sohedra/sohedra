<!-- A page button (`origin`, and `other` on request) beside a viewport the case configures: the
demo's only page button adds toasts, and its viewport takes no props and has no portal. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ToastIdList from "./toast-id-list.svelte";
	import ToastList from "./toast-list.svelte";

	let {
		toastManager,
		timeout,
		limit,
		viewportProps = {},
		list = "list",
		portal = false,
		other = false,
	}: {
		toastManager: Toast.Provider.Props["toastManager"];
		timeout?: number;
		limit?: number;
		viewportProps?: Partial<Toast.Viewport.Props>;
		/** `list`: toast-list.svelte; `ids`: toast-id-list.svelte. */
		list?: "list" | "ids";
		portal?: boolean;
		other?: boolean;
	} = $props();
</script>

{#snippet viewport()}
	<Toast.Viewport data-testid="viewport" {...viewportProps}>
		{#if list === "ids"}<ToastIdList />{:else}<ToastList />{/if}
	</Toast.Viewport>
{/snippet}

<Toast.Provider {toastManager} {timeout} {limit}>
	<button type="button">origin</button>
	{#if other}<button type="button">other</button>{/if}
	{#if portal}
		<Toast.Portal>{@render viewport()}</Toast.Portal>
	{:else}
		{@render viewport()}
	{/if}
</Toast.Provider>
