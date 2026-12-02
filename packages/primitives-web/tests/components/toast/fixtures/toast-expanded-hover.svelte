<!-- Holds the provider's hover state at `expanded`, also undoing hovers a real pointer left behind. -->
<script lang="ts">
	import { untrack } from "svelte";

	import { ToastProviderContext } from "#lib/components/toast/toast-context.js";

	let { expanded }: { expanded: boolean } = $props();

	const store = ToastProviderContext.get("Toast.Provider");

	// Before the part renders, so it renders expanded from the start (also on the server).
	store.setHovering(untrack(() => expanded));

	$effect.pre(() => {
		if (store.hovering !== expanded) {
			store.setHovering(expanded);
		}
	});
</script>
