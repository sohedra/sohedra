<!--
  @component
  A scroller for the items of a long select. Renders a `<scroll-view>` element.
-->
<script module lang="ts">
	import type { SelectListState } from "@sohedra/primitives-core/select";

	const STATE: SelectListState = {};
	// Lynx scrolls to an item only in a scroll-view that says which way it goes.
	const VERTICAL = { "scroll-orientation": "vertical" };
</script>

<script lang="ts">
	import { untrack } from "svelte";

	import { lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { lynxListFocus } from "../../foundation/list/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import type { SelectListProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectListProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.List");
	const positioner = SelectPositionerContext.get("Select.List");

	// 4. Own wiring
	/** How often Lynx laid the list out: again once the popup is placed, which gives it its height. */
	let layouts = $state(0);
	/** Whether the selected item is in view: the list isn't drawn at another place first. */
	let isShown = $state(untrack(() => !select.selection.hasSelectedValue));
	// The scroll to the selected item, after each layout of the placed popup. Lynx tells of a layout a
	// frame before it can scroll by it.
	$effect(() => {
		if (layouts === 0 || !positioner.position.isPositioned) return;
		const { scheduler } = lynxPlatform;
		let cancel = scheduler.frame(() => {
			const { activeIndex, collection } = select;
			const item = activeIndex === null ? null : collection.elementAt(activeIndex);
			if (item) lynxListFocus.scrollItem(item);
			cancel = scheduler.frame(() => (isShown = true));
		});
		return () => cancel();
	});
</script>

<!-- As high as its items, up to the room the popup leaves it. -->
<Part
	tag="scroll-view"
	{...VERTICAL}
	bind:ref
	state={STATE}
	style={`flex-shrink: 1; min-height: 0; opacity: ${isShown ? 1 : 0}`}
	onlayoutchange={() => (layouts += 1)}
	user={rest}
/>
