<!-- Places a part in a Provider and its Viewport. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Toast.Provider>
	<Toast.Viewport>{@render children()}</Toast.Viewport>
</Toast.Provider>
