<!--
  @component
  Groups related items with the corresponding label. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { SelectGroupState } from "@sohedra/primitives-core/select";

	const STATE: SelectGroupState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import type { SelectGroupProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectGroupProps = $props();
</script>

<Part bind:ref state={STATE} user={rest} />
