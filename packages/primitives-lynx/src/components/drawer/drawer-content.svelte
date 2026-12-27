<!--
  @component
  A container for the drawer contents. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { DrawerRootContext } from "./drawer-context.js";
	import type { DrawerContentProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerContentProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Content");
</script>

<Part bind:ref state={drawer.contentState} user={rest} />
