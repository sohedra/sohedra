<!--
  @component
  A scroller for the items of a long menu. Renders a `<scroll-view>` element.
-->
<script module lang="ts">
	import type { MenuListState } from "@sohedra/primitives-core/menu";

	const STATE: MenuListState = {};
	// Lynx scrolls to an item only in a scroll-view that says which way it goes.
	const VERTICAL = { "scroll-orientation": "vertical" };
</script>

<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { scrollToStart } from "../../foundation/list/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuListProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuListProps = $props();

	// 2. Store and context
	// The List belongs in a Menu.Root: outside one this throws.
	const { filter } = MenuRootContext.get("Menu.List");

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

<!-- As high as its items, up to the room the popup leaves it. -->
<Part
	tag="scroll-view"
	{...VERTICAL}
	bind:ref
	state={STATE}
	style="flex-shrink: 1; min-height: 0"
	{...attachment}
	user={rest}
/>
