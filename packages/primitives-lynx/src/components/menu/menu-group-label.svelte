<!--
  @component
  A label for the group of items around it. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { MenuGroupLabelState } from "@sohedra/primitives-core/menu";

	const STATE: MenuGroupLabelState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { MenuFilterGroupContext } from "./menu-context.js";
	import type { MenuGroupLabelProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuGroupLabelProps = $props();

	// 2. Store and context
	MenuFilterGroupContext.get("Menu.GroupLabel");
</script>

<Part bind:ref state={STATE} user={rest} />
