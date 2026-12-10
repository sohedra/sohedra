<!--
  @component
  A visual separator between items or groups. Renders a `<div>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import type { SelectSeparatorProps } from "./select-types.js";

	// 1. Props
	let {
		orientation = "horizontal",
		ref = $bindable(null),
		...rest
	}: SelectSeparatorProps = $props();
</script>

<!-- A listbox may only hold options and groups: the separator is presentational. -->
<Part tag="div" bind:ref state={{ orientation }} role="presentation" user={rest} />
