<!--
  @component
  Groups the individual tabs. Renders a `<view>` element.
-->
<script lang="ts">
	import { TabsListStore } from "@sohedra/primitives-core/tabs";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import {
		DirectionContext,
		keepLayout,
		lynxPlatform,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { tabsStateMapping } from "./tabs-attributes.js";
	import { TabsListContext, TabsRootContext } from "./tabs-context.js";
	import { revealActiveTab } from "./tabs-list-reveal.svelte.js";
	import type { TabsListProps } from "./tabs-types.js";

	// 1. Props
	let { activateOnFocus, loopFocus, ref = $bindable(null), ...rest }: TabsListProps = $props();

	// 2. Store and context
	const direction = DirectionContext.current();
	const list = new TabsListStore<LynxTypes>(
		() => ({ activateOnFocus, loopFocus, rtl: direction.direction === "rtl" }),
		{ root: TabsRootContext.get("Tabs.List"), order: lynxPlatform.order },
	);
	list.connect();
	list.roving.connect();
	revealActiveTab(list);
	TabsListContext.set(list);
	// The tabs are the list's composite items.
	InCompositeContext.set(true);
</script>

<Part
	bind:ref
	state={list.state}
	attrs={tabsStateMapping}
	onlayoutchange={keepLayout}
	{@attach list.attachElement}
	user={rest}
/>
