<!--
  @component
  A container for the drawer contents: a mouse press inside it selects text instead of dragging the drawer.
  Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { markContent } from "./drawer-content-marks.js";
	import { DrawerRootContext } from "./drawer-context.js";
	import type { DrawerContentProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerContentProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Content");
</script>

<Part bind:ref state={drawer.contentState} {@attach markContent} user={rest} />
