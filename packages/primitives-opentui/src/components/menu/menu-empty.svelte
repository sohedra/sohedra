<!--
  @component
  A message shown when the menu has no matching items. Requires the menu to be wrapped in
  `Menu.FilterProvider`. Renders a `<box>` element.
-->
<script module lang="ts">
	import type { MenuEmptyState } from "./menu-filter-types.js";

	const STATE: MenuEmptyState = {};
</script>

<script lang="ts">
	import { onMount } from "svelte";

	import { Part } from "../../foundation/kernel/index.js";
	import type { MenuEmptyProps } from "./menu-filter-types.js";
	import { useMenuFilterPart } from "./menu-filter.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuEmptyProps = $props();

	// 2. Store and context
	const { filter } = useMenuFilterPart("Empty");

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
