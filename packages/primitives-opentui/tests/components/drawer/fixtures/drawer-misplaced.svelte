<script lang="ts">
	import type { Component } from "svelte";

	import { Drawer } from "../../../../src/index.js";

	let { part, at = "nothing" }: { log?: string[]; part: unknown; at?: "nothing" | "root" } =
		$props();
	// Boundary: a part is a component whatever its props.
	const Misplaced = $derived(part as Component);
</script>

{#if at === "root"}
	<Drawer.Root defaultOpen><Misplaced /></Drawer.Root>
{:else}
	<Misplaced />
{/if}
