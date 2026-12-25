<script lang="ts">
	function fail(): string {
		throw new Error("boom");
	}
</script>

<svelte:boundary>
	<text>{fail()}</text>
	{#snippet failed(error)}
		<text>failed: {error}</text>
	{/snippet}
</svelte:boundary>
