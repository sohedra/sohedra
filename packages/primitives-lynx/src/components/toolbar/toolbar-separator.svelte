<!--
  @component
  A separator element accessible to screen readers, perpendicular to the toolbar. Renders a
  `<view>` element.
-->
<script lang="ts">
	import { Separator } from "../separator/index.js";
	import { ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarSeparatorProps } from "./toolbar-types.js";

	// 1. Props
	let { orientation, ref = $bindable(null), ...rest }: ToolbarSeparatorProps = $props();

	// 2. Store and context
	const root = ToolbarRootContext.get("Toolbar.Separator");
</script>

<Separator
	orientation={orientation ?? (root.orientation === "vertical" ? "horizontal" : "vertical")}
	{...rest}
	bind:ref
/>
