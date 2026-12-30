<!--
  @component
  A label for the group of items around it. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { SelectGroupLabelState } from "@sohedra/primitives-core/select";

	const STATE: SelectGroupLabelState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { SelectGroupContext } from "./select-context.js";
	import type { SelectGroupLabelProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectGroupLabelProps = $props();

	// 2. Store and context
	SelectGroupContext.get("Select.GroupLabel");
</script>

<Part bind:ref state={STATE} user={rest} />
