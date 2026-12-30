<script lang="ts">
	import type { Component } from "svelte";

	import { Popover } from "../../../../src/index.js";

	type PartName = Exclude<keyof typeof Popover, "Root" | "createHandle" | "Handle">;

	let { part, isInRoot = false }: { part: PartName; isInRoot?: boolean } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Popover[part] as unknown as Component);
</script>

{#if isInRoot}
	<Popover.Root defaultOpen><Part /></Popover.Root>
{:else}
	<Part />
{/if}
