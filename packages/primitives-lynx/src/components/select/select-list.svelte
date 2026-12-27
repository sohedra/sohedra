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
	import { useListReveal } from "../../foundation/list/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import type { SelectListProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectListProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.List");
	const positioner = SelectPositionerContext.get("Select.List");

	// 3. Shared behaviours
	const reveal = useListReveal(() => ({
		hasSelected: select.selection.hasSelectedValue,
		isPlaced: positioner.position.isPositioned,
		selectedElement: () =>
			select.activeIndex === null ? null : select.collection.elementAt(select.activeIndex),
	}));
</script>

<Part tag="scroll-view" bind:ref state={STATE} {...reveal.props} user={rest} />
