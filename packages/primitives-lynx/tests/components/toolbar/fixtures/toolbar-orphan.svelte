<script lang="ts">
	import type { Component } from "svelte";

	import { Toolbar } from "../../../../src/index.js";

	let { part }: { part: Exclude<keyof typeof Toolbar, "Root"> } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Toolbar[part] as unknown as Component);
</script>

<Part />
