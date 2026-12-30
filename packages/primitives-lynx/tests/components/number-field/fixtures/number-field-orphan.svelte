<script lang="ts">
	import type { Component } from "svelte";

	import { NumberField } from "../../../../src/index.js";

	let { part }: { part: Exclude<keyof typeof NumberField, "Root"> } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(NumberField[part] as Component);
</script>

<Part />
