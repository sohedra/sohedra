<!--
  @component
  A container for grouping a set of controls, such as buttons, toggle groups, or menus. Renders a
  `<box>` element.
-->
<script lang="ts">
	import { ToolbarStore } from "@sohedra/primitives-core/toolbar";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import { CompositeRootContext } from "../../foundation/composite/index.js";
	import {
		DirectionContext,
		Part,
		usePlatform,
		type OpenTUITypes,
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
	const toolbar = new ToolbarStore<OpenTUITypes>(
		() => ({ disabled, orientation, loopFocus, rtl: direction.direction === "rtl" }),
		{ order: usePlatform().order },
	);
	toolbar.roving.connect();
	ToolbarRootContext.set(toolbar);
	CompositeRootContext.set(toolbar.roving);
	InCompositeContext.set(true);
</script>

<Part
	bind:ref
	state={toolbar.state}
	flexDirection={
		toolbar.orientation === "vertical"
			? "column"
			: direction.direction === "rtl"
				? "row-reverse"
				: "row"
	}
	user={rest}
/>
