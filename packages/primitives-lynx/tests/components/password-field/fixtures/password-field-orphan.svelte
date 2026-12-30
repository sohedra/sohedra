<script lang="ts">
	import type { Component } from "svelte";

	import { PasswordField } from "../../../../src/index.js";

	let { part }: { part: Exclude<keyof typeof PasswordField, "Root"> } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(PasswordField[part] as Component);
</script>

<Part />
