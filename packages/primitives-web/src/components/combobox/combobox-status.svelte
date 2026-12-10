<!--
  @component
  Displays a status message whose content changes are announced politely to screen readers.
  Useful for conveying the status of an asynchronously loaded list. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { ComboboxStatusState } from "./combobox-types.js";

	const STATE: ComboboxStatusState = {};
</script>

<script lang="ts">
	import { attachLiveRegionMarker, Part } from "../../foundation/kernel/index.js";
	import type { ComboboxStatusProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxStatusProps = $props();
</script>

<Part
	tag="div"
	bind:ref
	state={STATE}
	role="status"
	aria-live="polite"
	aria-atomic="true"
	{@attach attachLiveRegionMarker}
	user={rest}
/>
