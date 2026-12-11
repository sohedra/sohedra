<!--
  @component
  Groups the individual tab buttons. Renders a `<div>` element.
-->
<script lang="ts">
	import { TabsListStore } from "@sohedra/primitives-core/tabs";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import { useRovingFocusRoot } from "../../foundation/composite/index.js";
	import {
		attachmentProps,
		DirectionContext,
		mergePropsN,
		Part,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { tabsStateMapping } from "./tabs-attributes.js";
	import { TabsListContext, TabsRootContext } from "./tabs-context.js";
	import { attachTabsListLayout } from "./tabs-list-layout.svelte.js";
	import type { TabsListProps } from "./tabs-types.js";

	// 1. Props
	let { activateOnFocus, loopFocus, ref = $bindable(null), ...rest }: TabsListProps = $props();

	// 2. Store and context
	const direction = DirectionContext.current();
	const list = new TabsListStore<WebTypes>(
		() => ({ activateOnFocus, loopFocus, rtl: direction.direction === "rtl" }),
		{ root: TabsRootContext.get("Tabs.List"), order: webPlatform.order },
	);
	list.connect();
	TabsListContext.set(list);
	// The buttons inside the list are composite items; the tabs are the only roving items.
	InCompositeContext.set(true);

	// 3. Shared behaviours
	const roving = useRovingFocusRoot(list.roving);

	// 4. Own wiring
	const layout = attachmentProps(attachTabsListLayout(list));
	const own = $derived(
		mergePropsN([
			roving.props,
			layout,
			{
				role: "tablist",
				"aria-orientation": list.root.orientation === "vertical" ? "vertical" : undefined,
			},
		]),
	);
</script>

<Part tag="div" bind:ref state={list.state} attrs={tabsStateMapping} {...own} user={rest} />
