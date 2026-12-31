<!--
  @component
  A scroller for the items of a long select. Renders a `<scroll-view>` element.
-->
<script module lang="ts">
	import type { SelectListState } from "@sohedra/primitives-core/select";

	const STATE: SelectListState = {};
</script>

<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { scrollToStart, useListReveal } from "../../foundation/list/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import type { SelectListProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectListProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.List");
	const positioner = SelectPositionerContext.get("Select.List");
	const { filter } = select;

	// 3. Shared behaviours
	const reveal = useListReveal(() => ({
		hasSelected: select.selection.hasSelectedValue,
		isPlaced: positioner.position.isPositioned,
		selectedElement() {
			const { activeIndex, collection } = select;
			return activeIndex === null || filter?.query.edited
				? null
				: collection.elementAt(activeIndex);
		},
	}));

	// 4. Own wiring
	let list: LynxElement | null = null;
	const attachment = attachmentProps((element) => {
		list = element;
		return () => (list = null);
	});
	// What is typed starts the list from the top.
	watch(
		() => filter?.query.shown,
		() => {
			if (filter?.query.edited) {
				scrollToStart(list);
			}
		},
		{ lazy: true },
	);
</script>

<Part tag="scroll-view" bind:ref state={STATE} {...reveal.props} {...attachment} user={rest} />
