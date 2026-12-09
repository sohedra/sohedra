<!--
  @component
  Shows its content when the query filters out every item. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { MenuEmptyState } from "@sohedra/primitives-core/menu";

	const STATE: MenuEmptyState = {};
</script>

<script lang="ts">
	import { onMount } from "svelte";

	import { Part } from "../../foundation/kernel/index.js";
	import type { MenuEmptyProps } from "./menu-filter-types.js";
	import { useMenuFilterPart } from "./menu-filter.svelte.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuEmptyProps = $props();

	// 2. Store and context
	const { filter } = useMenuFilterPart("Empty");

	// 4. Own wiring
	// Items mounting with the Empty join after its first render, and never on the server: deciding
	// once they have keeps the message from showing for a frame on every opening.
	let ready = $state(false);
	onMount(() => {
		ready = true;
	});
</script>

{#if ready && filter.matches.empty}
	<Part
		tag="div"
		bind:ref
		state={STATE}
		role="status"
		aria-live="polite"
		aria-atomic="true"
		user={rest}
	/>
{/if}
