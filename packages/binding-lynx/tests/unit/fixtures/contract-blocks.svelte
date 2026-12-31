<script lang="ts">
	let { on, items }: { on: boolean; items: string[] } = $props();
</script>

<view>
	{#if on}<text>yes</text>{:else}<text>no</text>{/if}{#each items as item (item)}
		<text>{item}</text>
	{/each}
</view>
