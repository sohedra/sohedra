<script lang="ts">
	import type { Component } from "svelte";

	import { Field } from "../../../../src/index.js";

	let { part }: { part: Exclude<keyof typeof Field, "Root"> } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Field[part] as Component);
</script>

<Part />
