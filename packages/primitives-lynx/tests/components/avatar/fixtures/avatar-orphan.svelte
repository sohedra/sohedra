<script lang="ts">
	import type { Component } from "svelte";

	import { Avatar } from "../../../../src/index.js";

	let { part }: { part: "Image" | "Fallback" } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Avatar[part] as unknown as Component);
</script>

<Part />
