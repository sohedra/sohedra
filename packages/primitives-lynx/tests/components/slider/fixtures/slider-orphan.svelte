<script lang="ts">
	import type { Component } from "svelte";

	import { Slider } from "../../../../src/index.js";

	let { part }: { part: Exclude<keyof typeof Slider, "Root"> } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Slider[part] as Component);
</script>

<Part />
