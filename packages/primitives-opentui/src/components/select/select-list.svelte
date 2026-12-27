<!--
  @component
  A scroller for the items of a long select. Renders a `<scrollbox>` element.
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

<!-- As high as its items, up to the room there is: OpenTUI shrinks no box that has a width. -->
<Part tag="scrollbox" bind:ref state={STATE} focusable={false} flexShrink={1} user={rest} />
