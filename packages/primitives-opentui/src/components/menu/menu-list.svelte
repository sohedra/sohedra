<!--
  @component
  A scroller for the items of a long menu. Renders a `<scrollbox>` element.
-->
<script module lang="ts">
	import type { MenuListState } from "@sohedra/primitives-core/menu";

	const STATE: MenuListState = {};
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

<!-- As high as its items, up to the room there is: OpenTUI shrinks no box that has a width. -->
<Part tag="scrollbox" bind:ref state={STATE} focusable={false} flexShrink={1} user={rest} />
