<script lang="ts">
	import { PanGesture } from "@sohedra/svelte-lynx";

	const rows = Array.from({ length: 30 }, (_, index) => index);
	const pan = new PanGesture({
		onUpdate: (event) => {
			"main thread";
			event.currentTarget.setStyleProperty("left", `${event.params.pageX}px`);
		},
	});
</script>

<list data-testid="list" list-type="single" span-count={1}>
	{#each rows as row (row)}
		<list-item item-key={row}><text>row {row}</text></list-item>
	{/each}
</list>
<view data-testid="box" main-thread:gesture={pan}><text>Drag</text></view>
