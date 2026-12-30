<!--
  @component
  Displays a status message, such as that of a list that loads. Renders a `<box>` element.
-->
<script module lang="ts">
	import type { ComboboxStatusState } from "@sohedra/primitives-core/combobox";

	const STATE: ComboboxStatusState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import type { ComboboxStatusProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxStatusProps = $props();
</script>

<Part bind:ref state={STATE} flexShrink={0} user={rest} />
