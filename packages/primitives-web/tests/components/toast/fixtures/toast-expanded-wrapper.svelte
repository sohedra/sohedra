<!-- Places a part in a Provider; the `expanded` state prop sets the provider's hover state. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	import ViewportConformanceHover from "./toast-expanded-hover.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Toast.Provider>
	<ViewportConformanceHover expanded={partProps.expanded === true} />
	{@render children()}
</Toast.Provider>
