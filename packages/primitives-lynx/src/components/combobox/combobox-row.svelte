<!--
  @component
  Displays a single row of items in a grid list. Enable `grid` on the root to use it. Renders a `<view>`
  element.
-->
<script module lang="ts">
	import type { ComboboxRowState } from "@sohedra/primitives-core/combobox";

	const STATE: ComboboxRowState = {};
</script>

<script lang="ts">
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { gridRows } from "./combobox-marks.js";
	import type { ComboboxRowProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxRowProps = $props();

	// 4. Own wiring
	const attachment = attachmentProps(gridRows.attach);
</script>

<Part
	bind:ref
	state={STATE}
	style="display: flex; flex-direction: row"
	{...attachment}
	user={rest}
/>
