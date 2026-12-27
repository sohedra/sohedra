<!--
  @component
  A scroller for the items of a long select. Renders a `<scrollbox>` element.
-->
<script module lang="ts">
	import type { SelectListState } from "@sohedra/primitives-core/select";

	const STATE: SelectListState = {};
</script>

<script lang="ts">
	import type { ScrollBoxRenderable } from "@opentui/core";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { GIVES_WAY } from "../../foundation/list/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectListProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectListProps = $props();

	// 2. Store and context
	const { filter } = SelectRootContext.get("Select.List");

	// 4. Own wiring
	// What is typed starts the list from the top.
	watch(
		() => filter?.query.shown,
		() => {
			// Boundary: the element is a scrollbox, or what a `render` snippet put in its place.
			const scroller = ref?.renderable as Partial<ScrollBoxRenderable> | undefined;
			if (filter?.query.edited && scroller?.scrollTop) scroller.scrollTop = 0;
		},
		{ lazy: true },
	);
</script>

<!-- As high as its items, up to the room there is: OpenTUI shrinks no box that has a width. In a
     filterable select a press on it leaves focus with the input. -->
<Part
	tag="scrollbox"
	bind:ref
	state={STATE}
	focusable={false}
	flexShrink={GIVES_WAY}
	onMouseDown={(event) => filter && event.preventDefault()}
	user={rest}
/>
