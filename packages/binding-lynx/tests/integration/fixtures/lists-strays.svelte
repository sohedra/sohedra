<script lang="ts">
	let { keys = ["a"] }: { keys?: (string | undefined)[] } = $props();
</script>

<list>
	<view><text>header</text></view>
	{#each keys as key, index (index)}
		<list-item item-key={key} reuse-identifier="card"><text>{key}</text></list-item>
	{/each}
</list>
