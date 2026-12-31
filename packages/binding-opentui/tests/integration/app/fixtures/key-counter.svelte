<script lang="ts">
	import { onKey, useRenderer } from "@sohedra/svelte-opentui";

	let { log }: { log: string[] } = $props();

	const renderer = useRenderer();
	let presses = $state(0);

	onKey((key) => {
		if (key.name === "space") {
			presses++;
		}
	});

	$effect(() => {
		// Tells the test the component's teardowns ran.
		return () => log.push("torn down");
	});
</script>

<text>{presses} presses, {renderer.width} wide</text>
