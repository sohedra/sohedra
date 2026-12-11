<!--
  @component
  A visual indicator placed over the currently active tab. Renders a `<box>` element.
-->
<script lang="ts">
	import { TabsIndicatorStore } from "@sohedra/primitives-core/tabs";

	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { TabsListContext } from "./tabs-context.js";
	import { measureActiveTab } from "./tabs-indicator-measure.js";
	import type { TabsIndicatorProps } from "./tabs-types.js";

	// 1. Props
	let { children, ...rest }: TabsIndicatorProps = $props();

	// 2. Store and context
	const list = TabsListContext.get("Tabs.Indicator");
	const root = list.root;
	const indicator = new TabsIndicatorStore<OpenTUITypes>({ list });

	// 4. Own wiring
	// Measures the active tab again after every change that can move it: the selection, the tabs,
	// a resize of the list or a tab.
	$effect(() => {
		// A resize of the list or a tab moves the active tab without a selection.
		void list.layoutVersion;
		const tab = root.value == null ? null : root.tabElement(root.value);
		indicator.measured(tab && list.element ? measureActiveTab(tab, list.element) : null);
	});

	// A terminal has no CSS variables: the part places its box over the active tab, and the box's
	// own options override that (`top`, `height` for an underline).
	const place = $derived({
		position: "absolute" as const,
		left: indicator.activeTabPosition?.left ?? 0,
		top: indicator.activeTabPosition?.top ?? 0,
		width: indicator.activeTabSize?.width ?? 0,
		height: indicator.activeTabSize?.height ?? 0,
	});
</script>

{#if indicator.rendered}
	<box {...place} visible={indicator.displayed} {...rest}
		>{@render children?.({ state: indicator.state })}</box
	>
{/if}
