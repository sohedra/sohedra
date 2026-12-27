<!--
  @component
  Groups related menu items with the corresponding label. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { MenuGroupState } from "@sohedra/primitives-core/menu";

	const STATE: MenuGroupState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { MenuFilterGroupContext, MenuRootContext } from "./menu-context.js";
	import type { MenuGroupProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuGroupProps = $props();

	// 2. Store and context
	const group = {};
	MenuFilterGroupContext.set(group);
	const filter = MenuRootContext.getOr(null)?.filter ?? null;
</script>

<!-- A group that the query left no items in hides, its label included. -->
<Part bind:ref state={STATE} user={rest} hidden={filter?.matches.isGroupHidden(group)} />
