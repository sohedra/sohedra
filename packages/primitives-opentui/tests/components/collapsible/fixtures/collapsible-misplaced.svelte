<script lang="ts">
	import type { Component } from "svelte";

	let { part }: { log?: string[]; part: unknown } = $props();
	// Boundary: a part is a component whatever its props.
	const Part = $derived(part as Component);
</script>

<Part />
