<script lang="ts">
	import type { Component } from "svelte";

	import { Select } from "../../../../src/index.js";

	type PartName = Exclude<keyof typeof Select, "useFilter" | "Root">;

	let { part, isInRoot = false }: { part: PartName; isInRoot?: boolean } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Select[part] as Component);
</script>

{#if isInRoot}
	<Select.Root defaultOpen><Part /></Select.Root>
{:else}
	<Part />
{/if}
