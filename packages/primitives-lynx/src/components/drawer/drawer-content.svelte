<!--
  @component
  A container for the drawer contents. Renders a `<view>` element.
-->
<script lang="ts">
	import { isPhone, Part } from "../../foundation/kernel/index.js";
	import { takePress } from "../../foundation/press/index.js";
	import { DrawerRootContext } from "./drawer-context.js";
	import type { DrawerContentProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerContentProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Content");

	// 4. Own wiring
	// The mouse drags the drawer by what is around its content, as on the web.
	const onmousedown = isPhone() ? undefined : takePress;
</script>

<Part bind:ref state={drawer.contentState} {onmousedown} user={rest} />
