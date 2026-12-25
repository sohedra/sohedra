<script lang="ts">
	let { log }: { log: string[] } = $props();

	$effect(() => {
		log.push("+fallback");
		return () => log.push("-fallback");
	});
</script>

<text>fallback</text>
