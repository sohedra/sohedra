<!--
  @component
  A container for grouping a set of controls, such as buttons, toggle groups, or menus. Renders a
  `<div>` element.
-->
<script lang="ts">
	import { ToolbarStore } from "@sohedra/primitives-core/toolbar";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import { CompositeRootContext, useRovingFocusRoot } from "../../foundation/composite/index.js";
	import {
		DirectionContext,
		Part,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarRootProps } from "./toolbar-types.js";

	// 1. Props
	let {
		disabled,
		orientation,
		loopFocus,
		ref = $bindable(null),
		...rest
	}: ToolbarRootProps = $props();

	// 2. Store and context
	const direction = DirectionContext.current();
	const toolbar = new ToolbarStore<WebTypes>(
		() => ({ disabled, orientation, loopFocus, rtl: direction.direction === "rtl" }),
		{ order: webPlatform.order },
	);
	ToolbarRootContext.set(toolbar);
	CompositeRootContext.set(toolbar.roving);
	InCompositeContext.set(true);

	// 3. Shared behaviours
	const roving = useRovingFocusRoot(toolbar.roving);
</script>

<Part
	tag="div"
	bind:ref
	state={toolbar.state}
	role="toolbar"
	aria-orientation={toolbar.orientation}
	{...roving.props}
	user={rest}
/>
