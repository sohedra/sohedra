<script lang="ts">
	import type { Component } from "svelte";

	import { Menu } from "../../../../src/index.js";

	type PartName = Exclude<keyof typeof Menu, "useFilter" | "Root" | "createHandle" | "Handle">;

	let { part, isInRoot = false }: { part: PartName; isInRoot?: boolean } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Menu[part] as unknown as Component);
</script>

{#if isInRoot}
	<Menu.Root defaultOpen><Part /></Menu.Root>
{:else}
	<Part />
{/if}
