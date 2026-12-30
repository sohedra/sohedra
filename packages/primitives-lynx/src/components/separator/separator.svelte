<!--
  @component
  A line or a gap that separates content. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import type { SeparatorProps } from "./separator-types.js";

	// 1. Props
	let { orientation = "horizontal", ref = $bindable(null), ...rest }: SeparatorProps = $props();
</script>

<Part bind:ref state={{ orientation }} user={rest} />
