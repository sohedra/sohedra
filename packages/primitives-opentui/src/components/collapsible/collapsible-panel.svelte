<!--
  @component
  A panel with the collapsible contents. Renders a `<box>` element.
-->
<script lang="ts">
	import { CollapsiblePanelStore } from "@sohedra/primitives-core/collapsible";

	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { useHiddenFocus } from "../../foundation/presence/index.js";
	import { CollapsibleRootContext } from "./collapsible-context.js";
	import { useCollapsiblePanelMotion } from "./collapsible-panel-motion.svelte.js";
	import type { CollapsiblePanelProps } from "./collapsible-types.js";

	// 1. Props
	let { keepMounted, ref = $bindable(null), ...rest }: CollapsiblePanelProps = $props();

	// 2. Store and context
	const collapsible = CollapsibleRootContext.get("Collapsible.Panel");
	const panel = new CollapsiblePanelStore(
		() => ({ keepMounted, hiddenUntilFound: undefined, id: undefined }),
		{
			root: collapsible,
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
</script>

{#if panel.shouldRender}
	<Part bind:ref state={panel.state} user={rest} hidden={panel.hidden} />
{/if}
