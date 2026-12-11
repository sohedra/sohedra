<!--
  An app that mounts `KeyCounter` as a layer at the renderer's root, with its own contexts, until
  `h` is pressed.
-->
<script lang="ts">
	import { getAllContexts } from "svelte";

	import { elementOf, mount, onKey, unmount, useRenderer } from "../../../src/app/index.ts";
	import KeyCounter from "./key-counter.svelte";

	let { log }: { log: string[] } = $props();

	let shown = $state(true);
	onKey((key) => {
		if (key.name === "h") shown = false;
	});

	const target = elementOf(useRenderer().root)!;
	const context = getAllContexts();
	// The layer is mounted while `shown`.
	$effect(() => {
		if (!shown) return;
		const layer = mount(KeyCounter, { target, context, props: { log } });
		return () => void unmount(layer);
	});
</script>

<text>app</text>
