<!--
  @component
  A visual separator between items or groups. Renders a `<div>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import type { ComboboxSeparatorProps } from "./combobox-types.js";

	// 1. Props
	let {
		orientation = "horizontal",
		ref = $bindable(null),
		...rest
	}: ComboboxSeparatorProps = $props();
</script>

<Part tag="div" bind:ref state={{ orientation }} role="presentation" user={rest} />
