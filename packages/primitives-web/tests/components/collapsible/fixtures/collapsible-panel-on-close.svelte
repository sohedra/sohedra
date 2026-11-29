<!-- Calls `onClose` from an effect whenever `open` turns false. -->
<script lang="ts">
	import { untrack } from "svelte";

	let { open, onClose }: { open: boolean; onClose: () => void } = $props();

	$effect(() => {
		if (!open) {
			untrack(onClose);
		}
	});
</script>
