<!--
  @component
  A separator element accessible to screen readers. Renders a `<div>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import type { SeparatorProps } from "./separator-types.js";

	// 1. Props
	let { orientation = "horizontal", ref = $bindable(null), ...rest }: SeparatorProps = $props();
</script>

<Part
	tag="div"
	bind:ref
	state={{ orientation }}
	role="separator"
	aria-orientation={orientation}
	user={rest}
/>
