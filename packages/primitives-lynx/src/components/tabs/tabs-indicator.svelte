<!--
  @component
  A visual indicator placed over the currently active tab. Renders a `<view>` element. It starts
  inside the list's border: a list with a border puts the border on an inner view.
-->
<script lang="ts">
	import { TabsIndicatorStore } from "@sohedra/primitives-core/tabs";

	import { layout, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { tabsIndicatorStateMapping } from "./tabs-attributes.js";
	import { TabsListContext } from "./tabs-context.js";
	import { measureActiveTab } from "./tabs-indicator-measure.js";
	import type { TabsIndicatorProps } from "./tabs-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: TabsIndicatorProps = $props();

	// 2. Store and context
	const list = TabsListContext.get("Tabs.Indicator");
	const root = list.root;
	const indicator = new TabsIndicatorStore<LynxTypes>({ list });

	// 4. Own wiring
	// Measures the active tab again after every change that can move it: the selection, the tabs,
	// a new box Lynx reports for the list or the active tab.
	$effect(() => {
		const tab = root.value == null ? null : root.tabElement(root.value);
		const size = tab && layout.get(tab);
		const listSize = list.element && layout.get(list.element);
		if (!tab || !list.element || !size || !listSize) {
			indicator.measured(null);
			return;
		}
		let isCurrent = true;
		measureActiveTab({ element: tab, size }, { element: list.element, size: listSize }).then(
			(measurement) => {
				if (isCurrent) {
					indicator.measured(measurement);
				}
			},
			// One of them has left the page.
			() => {},
		);
		return () => {
			isCurrent = false;
		};
	});

	// The part places its view over the active tab; the user's `style` overrides that (`top` and
	// `height` for an underline).
	const place = $derived.by(() => {
		const position = indicator.activeTabPosition;
		const size = indicator.activeTabSize;
		return `position: absolute; left: ${position?.left ?? 0}px; top: ${position?.top ?? 0}px; width: ${size?.width ?? 0}px; height: ${size?.height ?? 0}px`;
	});
</script>

{#if indicator.rendered}
	<Part
		bind:ref
		state={indicator.state}
		attrs={tabsIndicatorStateMapping}
		style={place}
		user={rest}
		hidden={!indicator.displayed}
	/>
{/if}
