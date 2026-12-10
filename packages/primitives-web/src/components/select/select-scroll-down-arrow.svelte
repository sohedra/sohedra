<!--
  @component
  An element that scrolls the select popup down when hovered. Does not render when using touch
  input. Renders a `<div>` element.
-->
<script lang="ts">
	import SelectScrollArrow from "./select-scroll-arrow.svelte";
	import type { SelectScrollDownArrowProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectScrollDownArrowProps = $props();
</script>

<SelectScrollArrow {...rest} bind:ref direction="down" />
