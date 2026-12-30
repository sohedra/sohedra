<script lang="ts">
	import type { Component } from "svelte";

	import { Meter } from "../../../../src/index.js";

	let { part }: { part: Exclude<keyof typeof Meter, "Root"> } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Meter[part] as unknown as Component);
</script>

<Part />
