<script lang="ts">
	import type { Component, Snippet } from "svelte";

	import type { RenderProps } from "../../../../src/foundation/kernel/index.js";

	let { part, asBox = false }: { log?: string[]; part: unknown; asBox?: boolean } = $props();
	// Boundary: a part is a component whatever its props.
	const Part = $derived(part as Component<{ render?: Snippet<[{ props: RenderProps }]> }>);
</script>

{#snippet box({ props }: { props: RenderProps })}<box {...props}></box>{/snippet}

<Part render={asBox ? box : undefined} />
