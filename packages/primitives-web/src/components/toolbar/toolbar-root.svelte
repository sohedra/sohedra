<!--
  @component
  A container for grouping a set of controls, such as buttons, toggle groups, or menus. Renders a
  `<div>` element.
-->
<script lang="ts">
	import type { RovingFocus } from "@sohedra/primitives-core/foundation/composite";
	import { ToolbarStore } from "@sohedra/primitives-core/toolbar";

	import { CompositeRootContext, useRovingFocusRoot } from "../../foundation/composite/index.js";
	import {
		DirectionContext,
		LTR,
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
	const direction = DirectionContext.getOr(LTR);
	const toolbar = new ToolbarStore<WebTypes>(
		() => ({ disabled, orientation, loopFocus, direction: direction.direction }),
		{ order: webPlatform.order },
	);
	ToolbarRootContext.set(toolbar);
	// Boundary: the context holds one roving type; the toolbar's items metadata is its own.
	CompositeRootContext.set(toolbar.roving as unknown as RovingFocus<WebTypes>);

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
