<script lang="ts">
	import type { Component } from "svelte";

	import { Menu } from "../../../../src/index.js";

	let {
		part,
		at = "nothing",
		props = {},
		modal,
	}: {
		log?: string[];
		part: unknown;
		at?: "nothing" | "root" | "popup";
		props?: Record<string, unknown>;
		/** The `modal` of a submenu around the part. */
		modal?: boolean;
	} = $props();
	// Boundary: a part is a component whatever its props.
	const Part = $derived(part as Component<Record<string, unknown>>);
</script>

{#if at === "nothing"}
	<Part {...props} />
{:else}
	<Menu.Root defaultOpen>
		{#if at === "root"}
			<Part {...props} />
		{:else}
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup><Part {modal} {...props} /></Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		{/if}
	</Menu.Root>
{/if}
