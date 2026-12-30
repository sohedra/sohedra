<script lang="ts">
	import type { Component } from "svelte";

	import { Progress } from "../../../../src/index.js";

	let { part }: { part: Exclude<keyof typeof Progress, "Root"> } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Progress[part] as unknown as Component);
</script>

<Part />
