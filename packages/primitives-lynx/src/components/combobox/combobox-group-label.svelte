<!--
  @component
  A label for the group of items around it. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { ComboboxGroupLabelState } from "@sohedra/primitives-core/combobox";

	const STATE: ComboboxGroupLabelState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { ComboboxGroupContext } from "./combobox-context.js";
	import type { ComboboxGroupLabelProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxGroupLabelProps = $props();

	// 2. Store and context
	ComboboxGroupContext.get("Combobox.GroupLabel");
</script>

<Part bind:ref state={STATE} user={rest} />
