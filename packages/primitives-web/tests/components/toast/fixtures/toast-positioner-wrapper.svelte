<!-- Places a part in a Toast.Positioner for a fixed toast, inside a Provider. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();

	const toast: Toast.Root.ToastObject = { id: "test", title: "Toast title" };
</script>

<Toast.Provider>
	<Toast.Positioner {toast}>{@render children()}</Toast.Positioner>
</Toast.Provider>
