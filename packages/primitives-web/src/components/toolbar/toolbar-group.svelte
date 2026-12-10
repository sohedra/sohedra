<!--
  @component
  Groups several toolbar items or toggles. Renders a `<div>` element.
-->
<script lang="ts">
	import { ToolbarGroupStore } from "@sohedra/primitives-core/toolbar";

	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
	import { ToolbarGroupContext, ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarGroupProps } from "./toolbar-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: ToolbarGroupProps = $props();

	// 2. Store and context
	const group = new ToolbarGroupStore<WebTypes>(() => ({ disabled }), {
		root: ToolbarRootContext.get("Toolbar.Group"),
	});
	ToolbarGroupContext.set(group);
</script>

<Part tag="div" bind:ref state={group.state} role="group" user={rest} />
