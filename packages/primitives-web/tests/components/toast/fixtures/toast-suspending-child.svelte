<!-- Reports that it rendered, then awaits a promise that never settles. -->
<script lang="ts">
	let { onRender }: { onRender: () => void } = $props();

	// svelte-ignore state_referenced_locally
	onRender();

	const never = new Promise<string>(() => {});
</script>

{await never}
