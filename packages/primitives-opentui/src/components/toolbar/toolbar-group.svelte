<!--
  @component
  Groups several toolbar items or toggles. Renders a `<box>` element.
-->
<script lang="ts">
	import { ToolbarGroupStore } from "@sohedra/primitives-core/toolbar";

	import { DirectionContext, Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { ToolbarGroupContext, ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarGroupProps } from "./toolbar-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: ToolbarGroupProps = $props();

	// 2. Store and context
	const direction = DirectionContext.current();
	const group = new ToolbarGroupStore<OpenTUITypes>(() => ({ disabled }), {
		root: ToolbarRootContext.get("Toolbar.Group"),
	});
	ToolbarGroupContext.set(group);
</script>

<Part
	bind:ref
	state={group.state}
	flexDirection={
		group.state.orientation === "vertical"
			? "column"
			: direction.direction === "rtl"
				? "row-reverse"
				: "row"
	}
	user={rest}
/>
