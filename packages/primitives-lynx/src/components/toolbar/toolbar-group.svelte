<!--
  @component
  Groups several toolbar items or toggles. Renders a `<view>` element.
-->
<script lang="ts">
	import { ToolbarGroupStore } from "@sohedra/primitives-core/toolbar";

	import { Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { ToolbarGroupContext, ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarGroupProps } from "./toolbar-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: ToolbarGroupProps = $props();

	// 2. Store and context
	const group = new ToolbarGroupStore<LynxTypes>(() => ({ disabled }), {
		root: ToolbarRootContext.get("Toolbar.Group"),
	});
	ToolbarGroupContext.set(group);
</script>

<Part bind:ref state={group.state} user={rest} />
