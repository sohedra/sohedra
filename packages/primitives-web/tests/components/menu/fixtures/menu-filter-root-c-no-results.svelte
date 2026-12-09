<!-- The `NoResults`: reports its mount. -->
<script lang="ts">
	let { onMount }: { onMount: () => void } = $props();

	$effect(() => {
		onMount();
	});
</script>

No results
