<!--
  @component
  A collapsible panel with the accordion item contents. Renders a `<div>` element.
-->
<script module lang="ts">
	import { AccordionPanelCssVariables } from "./accordion-attributes.js";

	/** The CSS variables the panel's size is written to. */
	const SIZE_VARIABLES = {
		height: AccordionPanelCssVariables.accordionPanelHeight,
		width: AccordionPanelCssVariables.accordionPanelWidth,
	};
</script>

<script lang="ts">
	import { ACCORDION_PANEL_KEEP_MOUNTED_WARNING } from "@sohedra/primitives-core/accordion";
	import { CollapsiblePanelStore } from "@sohedra/primitives-core/collapsible";

	import { Part, webScheduler } from "../../foundation/kernel/index.js";
	import { useCollapsiblePanelMotion } from "../collapsible/collapsible-panel-motion.svelte.js";
	import { accordionStateMapping } from "./accordion-attributes.js";
	import { AccordionItemContext, AccordionRootContext } from "./accordion-context.js";
	import type { AccordionPanelProps, AccordionPanelState } from "./accordion-types.js";

	// 1. Props
	let {
		hiddenUntilFound,
		keepMounted,
		id,
		style,
		ref = $bindable(null),
		...rest
	}: AccordionPanelProps = $props();

	// 2. Store and context
	const accordion = AccordionRootContext.get("Accordion.Panel");
	const item = AccordionItemContext.get("Accordion.Panel");
	// The panel's own props win over the ones the root gives every panel.
	const panel = new CollapsiblePanelStore(
		() => ({
			keepMounted,
			hiddenUntilFound,
			id,
			defaultKeepMounted: accordion.keepMounted,
			defaultHiddenUntilFound: accordion.hiddenUntilFound,
		}),
		{
			root: item.collapsible,
			scheduler: webScheduler,
			keepMountedWarning: ACCORDION_PANEL_KEEP_MOUNTED_WARNING,
		},
	);
	panel.connect();

	// 3. Shared behaviours
	const motion = useCollapsiblePanelMotion<AccordionPanelState>(panel, () => ({ style }), {
		sizeVariables: SIZE_VARIABLES,
	});

	// 4. Own wiring
	const state: AccordionPanelState = $derived({
		...item.state,
		transitionStatus: panel.transitionStatus,
	});
</script>

<!-- A region labelled by the item's trigger. -->
{#if panel.shouldRender}
	<Part
		tag="div"
		bind:ref
		{state}
		attrs={accordionStateMapping}
		{...motion.props}
		role="region"
		aria-labelledby={item.triggerId}
		user={{ ...rest, style: motion.style }}
	/>
{/if}
