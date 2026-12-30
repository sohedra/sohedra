<script lang="ts">
	import { type Component, untrack } from "svelte";

	import { Toast } from "../../../../src/index.js";

	let {
		part,
		at = "nothing",
		props = {},
		usesManager = false,
	}: {
		log?: string[];
		part?: unknown;
		at?: "nothing" | "provider";
		props?: Record<string, unknown>;
		/** Calls `useToastManager` here, outside any Provider. */
		usesManager?: boolean;
	} = $props();
	// Boundary: a part is a component whatever its props.
	const Part = $derived(part as Component<Record<string, unknown>>);
	if (untrack(() => usesManager)) {
		Toast.useToastManager();
	}
</script>

{#if at === "provider"}
	<Toast.Provider><Part {...props} /></Toast.Provider>
{:else}
	<Part {...props} />
{/if}
