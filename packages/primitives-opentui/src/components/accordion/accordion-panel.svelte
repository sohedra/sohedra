<!--
  @component
  A collapsible panel with the accordion item contents. Renders a `<box>` element.
-->
<script lang="ts">
	import { CollapsiblePanelStore } from "@sohedra/primitives-core/collapsible";

	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { useHiddenFocus } from "../../foundation/presence/index.js";
	import { useCollapsiblePanelMotion } from "../collapsible/collapsible-panel-motion.svelte.js";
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
			scheduler: usePlatform().scheduler,
		},
	);
	panel.connect();

	// 3. Shared behaviours
	useCollapsiblePanelMotion(panel);
	useHiddenFocus(
		() => panel.hidden,
		() => ref,
	);

	// 4. Own wiring
	const state: AccordionPanelState = $derived(item.panelState(panel.transitionStatus));
</script>

{#if panel.shouldRender}
	<Part bind:ref {state} user={rest} hidden={panel.hidden} />
{/if}
