<!--
	@component
	A container for the drawer contents: a mouse press inside it selects text instead of starting
	a swipe. Renders a `<div>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { DRAWER_CONTENT_ATTRIBUTE } from "./drawer-attributes.js";
	import { DrawerRootContext } from "./drawer-context.js";
	import type { DrawerContentProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerContentProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Content");

	// 4. Own wiring
	const content = { [DRAWER_CONTENT_ATTRIBUTE]: "" };
</script>

<Part tag="div" bind:ref state={drawer.contentState} {...content} user={rest} />
