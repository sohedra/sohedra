<!--
  @component
  Displays a single row of items in a grid list. Enable `grid` on the root to use it. Renders a `<box>`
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

<Part bind:ref state={STATE} flexDirection="row" {...attachment} user={rest} />
