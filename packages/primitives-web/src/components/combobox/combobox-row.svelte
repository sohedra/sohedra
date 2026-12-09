<!--
  @component
  Displays a single row of items in a grid list. Enable `grid` on the root to use it. Renders a
  `<div>` element.
-->
<script module lang="ts">
	import type { ComboboxRowState } from "./combobox-types.js";

	const STATE: ComboboxRowState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { ComboboxRowContext } from "./combobox-context.js";
	import type { ComboboxRowProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxRowProps = $props();

	// 2. Store and context
	// The items inside are grid cells.
	ComboboxRowContext.set(true);
</script>

<Part tag="div" bind:ref state={STATE} role="row" user={rest} />
