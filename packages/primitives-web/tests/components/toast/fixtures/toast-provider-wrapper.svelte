<!-- Places a part in a Provider. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	let { children }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Toast.Provider>{@render children()}</Toast.Provider>
