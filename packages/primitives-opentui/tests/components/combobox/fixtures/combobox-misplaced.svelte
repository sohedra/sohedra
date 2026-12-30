<script lang="ts">
	import type { Component } from "svelte";

	import { Combobox } from "../../../../src/index.js";

	let {
		part,
		at = "nothing",
	}: {
		log?: string[];
		part: unknown;
		at?: "nothing" | "root" | "portal" | "popup" | "chips";
	} = $props();
	// Boundary: a part is a component whatever its props.
	const Part = $derived(part as Component);
</script>

{#if at === "nothing"}
	<Part />
{:else}
	<Combobox.Root defaultOpen multiple>
		<Combobox.Input />
		{#if at === "root"}
			<Part />
		{:else if at === "chips"}
			<Combobox.Chips><Part /></Combobox.Chips>
		{:else}
			<Combobox.Portal>
				{#if at === "portal"}
					<Part />
				{:else}
					<Combobox.Positioner>
						<Combobox.Popup><Part /></Combobox.Popup>
					</Combobox.Positioner>
				{/if}
			</Combobox.Portal>
		{/if}
	</Combobox.Root>
{/if}
