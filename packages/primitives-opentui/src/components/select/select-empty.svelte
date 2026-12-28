<!--
  @component
  A message shown when the select has no matching items. Requires the select to be wrapped in
  `Select.FilterProvider`. Renders a `<box>` element.
-->
<script module lang="ts">
	import type { SelectEmptyState } from "./select-types.js";

	const STATE: SelectEmptyState = {};
</script>

<script lang="ts">
	import { onMount } from "svelte";

	import { Part } from "../../foundation/kernel/index.js";
	import { useSelectFilterPart } from "./select-filter.js";
	import type { SelectEmptyProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectEmptyProps = $props();

	// 2. Store and context
	const { filter } = useSelectFilterPart("Empty");

	// 4. Own wiring
	// Items mounting with the Empty join after its first render. Deciding
	// once they have keeps the message from showing for a frame on every opening.
	let ready = $state(false);
	onMount(() => {
		ready = true;
	});
</script>

{#if ready && filter.matches.empty}
	<!-- Not shrunk: a list with a border or a height of its own would take the message's row in a low popup. -->
	<Part bind:ref state={STATE} flexShrink={0} user={rest} />
{/if}
