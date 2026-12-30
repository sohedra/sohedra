<script lang="ts">
	import type { Component } from "svelte";

	import { Drawer } from "../../../../src/index.js";

	type PartName = Exclude<keyof typeof Drawer, "Root" | "createHandle" | "Handle">;

	let { part, isInRoot = false }: { part: PartName; isInRoot?: boolean } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Drawer[part] as unknown as Component);
</script>

{#if isInRoot}
	<Drawer.Root defaultOpen><Part /></Drawer.Root>
{:else}
	<Part />
{/if}
