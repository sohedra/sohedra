<script lang="ts">
	import type { Component } from "svelte";

	import { Accordion } from "../../../../src/index.js";

	let {
		part,
		isInRoot = false,
	}: { part: Exclude<keyof typeof Accordion, "Root">; isInRoot?: boolean } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Accordion[part] as unknown as Component);
</script>

{#if isInRoot}
	<Accordion.Root><Part /></Accordion.Root>
{:else}
	<Part />
{/if}
