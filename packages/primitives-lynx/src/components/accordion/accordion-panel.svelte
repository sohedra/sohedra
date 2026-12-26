<!--
  @component
  A collapsible panel with the accordion item contents. Renders a `<view>` element.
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
	import { CollapsiblePanelStore } from "@sohedra/primitives-core/collapsible";

	import { lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { useCollapsiblePanelMotion } from "../collapsible/collapsible-panel-motion.svelte.js";
	import { accordionStateMapping } from "./accordion-attributes.js";
	import { AccordionItemContext, AccordionRootContext } from "./accordion-context.js";
	import type { AccordionPanelProps, AccordionPanelState } from "./accordion-types.js";

	// 1. Props
	let { keepMounted, ref = $bindable(null), ...rest }: AccordionPanelProps = $props();

	// 2. Store and context
	const accordion = AccordionRootContext.get("Accordion.Panel");
	const item = AccordionItemContext.get("Accordion.Panel");
	// The panel's own props win over the ones the root gives every panel.
	const panel = new CollapsiblePanelStore(
		() => ({
			keepMounted,
			hiddenUntilFound: undefined,
			id: undefined,
			defaultKeepMounted: accordion.keepMounted,
		}),
		{
			root: item.collapsible,
			scheduler: lynxPlatform.scheduler,
			measuresAtOnce: false,
		},
	);
	panel.connect();

	// 3. Shared behaviours
	const motion = useCollapsiblePanelMotion(panel, { sizeVariables: SIZE_VARIABLES });

	// 4. Own wiring
	const state: AccordionPanelState = $derived(item.panelState(panel.transitionStatus));
</script>

{#snippet body({ state: shown }: { state: AccordionPanelState })}
	<view {...motion.content}>{@render rest.children?.({ state: shown })}</view>
{/snippet}

{#if panel.shouldRender}
	<Part
		bind:ref
		{state}
		attrs={accordionStateMapping}
		{...motion.props}
		user={rest}
		after={motion.after}
		{body}
		hidden={panel.hidden}
	/>
{/if}
