<!--
  @component
  A panel with the collapsible contents. Renders a `<view>` element.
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
	import {
		CollapsiblePanelStore,
		type CollapsiblePanelState,
	} from "@sohedra/primitives-core/collapsible";

	import { lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { collapsibleStateMapping } from "./collapsible-attributes.js";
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
			scheduler: lynxPlatform.scheduler,
			measuresAtOnce: false,
		},
	);
	panel.connect();

	// 3. Shared behaviours
	const motion = useCollapsiblePanelMotion(panel, { sizeVariables: SIZE_VARIABLES });
</script>

{#snippet body({ state }: { state: CollapsiblePanelState })}
	<view {...motion.content}>{@render rest.children?.({ state })}</view>
{/snippet}

{#if panel.shouldRender}
	<Part
		bind:ref
		state={panel.state}
		attrs={collapsibleStateMapping}
		{...motion.props}
		user={rest}
		after={motion.after}
		{body}
		hidden={panel.hidden}
	/>
{/if}
