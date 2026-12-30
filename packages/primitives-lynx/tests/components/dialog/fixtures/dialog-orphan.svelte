<script lang="ts">
	import type { Component } from "svelte";

	import { Dialog } from "../../../../src/index.js";

	type PartName = Exclude<keyof typeof Dialog, "Root" | "createHandle" | "Handle">;

	let { part, isInRoot = false }: { part: PartName; isInRoot?: boolean } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Dialog[part] as unknown as Component);
</script>

{#if isInRoot}
	<Dialog.Root defaultOpen><Part /></Dialog.Root>
{:else}
	<Part />
{/if}
