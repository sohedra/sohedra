<!--
  @component
  A panel with the collapsible contents. Renders a `<div>` element.
-->
<script module lang="ts">
	import { CollapsiblePanelCssVariables } from "./collapsible-attributes.js";

	/** The CSS variables the panel's size is written to. */
	const SIZE_VARIABLES = {
		height: CollapsiblePanelCssVariables.collapsiblePanelHeight,
		width: CollapsiblePanelCssVariables.collapsiblePanelWidth,
	};
</script>

<script lang="ts">
	import { CollapsiblePanelStore } from "@sohedra/primitives-core/collapsible";

	import { Part, webScheduler } from "../../foundation/kernel/index.js";
	import { collapsibleStateMapping } from "./collapsible-attributes.js";
	import { CollapsibleRootContext } from "./collapsible-context.js";
	import { useCollapsiblePanelMotion } from "./collapsible-panel-motion.svelte.js";
	import type { CollapsiblePanelProps } from "./collapsible-types.js";

	// 1. Props
	let {
		hiddenUntilFound,
		keepMounted,
		id,
		style,
		ref = $bindable(null),
		...rest
	}: CollapsiblePanelProps = $props();

	// 2. Store and context
	const collapsible = CollapsibleRootContext.get("Collapsible.Panel");
	const panel = new CollapsiblePanelStore(() => ({ keepMounted, hiddenUntilFound, id }), {
		root: collapsible,
		scheduler: webScheduler,
	});
	panel.connect();

	// 3. Shared behaviours
	const motion = useCollapsiblePanelMotion(panel, () => ({ style }), {
		sizeVariables: SIZE_VARIABLES,
	});
</script>

{#if panel.shouldRender}
	<Part
		tag="div"
		bind:ref
		state={panel.state}
		attrs={collapsibleStateMapping}
		{...motion.props}
		user={{ ...rest, style: motion.style }}
	/>
{/if}
