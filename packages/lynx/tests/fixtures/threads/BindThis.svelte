<script lang="ts">
	let { handles }: { handles: Record<string, unknown> } = $props();
	let shown = $state(true);
	let bound: unknown = $state();
	$effect(() => {
		handles["bound"] = bound;
	});
</script>

{#if shown}
	<view class="target" bind:this={bound} {@attach (node) => void (handles["attached"] = node)}
	></view>
{/if}
<view class="hide" ontap={() => (shown = false)}></view>
