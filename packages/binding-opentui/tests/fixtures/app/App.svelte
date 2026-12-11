<script lang="ts">
	import { counter } from "./counter.svelte.ts";

	let items = $state(["a", "b"]);

	// Keeps the process alive until the app is torn down.
	$effect(() => {
		const timer = setInterval(() => {}, 1000);
		return () => clearInterval(timer);
	});

	export function more(): void {
		counter.count++;
		items = [...items, "c"];
	}
</script>

<box border width={20}>
	Count: {counter.count}
	{#each items as item (item)}
		<text>- {item}</text>
	{/each}
	<text>Hello <b>world</b></text>
</box>
