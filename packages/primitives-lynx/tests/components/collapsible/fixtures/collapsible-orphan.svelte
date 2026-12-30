<script lang="ts">
	import type { Component } from "svelte";

	import { Collapsible } from "../../../../src/index.js";

	let { part }: { part: "Trigger" | "Panel" } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Collapsible[part] as unknown as Component);
</script>

<Part />
