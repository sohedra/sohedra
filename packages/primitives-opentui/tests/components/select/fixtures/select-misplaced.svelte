<script lang="ts">
	import type { Component } from "svelte";

	import { Select } from "../../../../src/index.js";

	let {
		part,
		at = "nothing",
	}: {
		log?: string[];
		part: unknown;
		at?: "nothing" | "root" | "positioner" | "popup";
	} = $props();
	// Boundary: a part is a component whatever its props.
	const Part = $derived(part as Component);
</script>

{#if at === "nothing"}
	<Part />
{:else}
	<Select.Root defaultOpen>
		{#if at === "root"}
			<Part />
		{:else}
			<Select.Portal>
				<Select.Positioner>
					{#if at === "positioner"}
						<Part />
					{:else}
						<Select.Popup><Part /></Select.Popup>
					{/if}
				</Select.Positioner>
			</Select.Portal>
		{/if}
	</Select.Root>
{/if}
