<script lang="ts">
	import type { Component } from "svelte";

	import { Dialog } from "../../../../src/index.js";

	let { part: Part, at = "nothing" }: { log?: string[]; part: unknown; at?: "nothing" | "root" } =
		$props();
	// Boundary: a part is a component whatever its props.
	const Misplaced = $derived(Part as Component);
</script>

{#if at === "root"}
	<Dialog.Root defaultOpen><Misplaced /></Dialog.Root>
{:else}
	<Misplaced />
{/if}
