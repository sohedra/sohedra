<!--
  @component
  An element that scrolls the select popup up when hovered. Does not render when using touch
  input. Renders a `<div>` element.
-->
<script lang="ts">
	import SelectScrollArrow from "./select-scroll-arrow.svelte";
	import type { SelectScrollUpArrowProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectScrollUpArrowProps = $props();
</script>

<SelectScrollArrow {...rest} bind:ref direction="up" />
