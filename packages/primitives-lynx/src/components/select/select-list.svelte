<!--
  @component
  A scroller for the items of a long select. Renders a `<scroll-view>` element.
-->
<script module lang="ts">
	import type { SelectListState } from "@sohedra/primitives-core/select";

	const STATE: SelectListState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectListProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectListProps = $props();

	// 2. Store and context
	// The List belongs in a Select.Root: outside one this throws.
	SelectRootContext.get("Select.List");
</script>

<!-- As high as its items, up to the room the popup leaves it. -->
<Part tag="scroll-view" bind:ref state={STATE} style="flex-shrink: 1; min-height: 0" user={rest} />
