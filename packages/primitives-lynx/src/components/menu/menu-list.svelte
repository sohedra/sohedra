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
	import { Part } from "../../foundation/kernel/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuListProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuListProps = $props();

	// 2. Store and context
	// The List belongs in a Menu.Root: outside one this throws.
	MenuRootContext.get("Menu.List");
</script>

<!-- As high as its items, up to the room the popup leaves it. -->
<Part
	tag="scroll-view"
	{...VERTICAL}
	bind:ref
	state={STATE}
	style="flex-shrink: 1; min-height: 0"
	user={rest}
/>
