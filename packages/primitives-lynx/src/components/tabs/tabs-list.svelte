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
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { TabsListContext, TabsRootContext } from "./tabs-context.js";
	import type { TabsListProps } from "./tabs-types.js";

	// 1. Props
	let { activateOnFocus, loopFocus, children, ...rest }: TabsListProps = $props();

	// 2. Store and context
	const direction = DirectionContext.current();
	const list = new TabsListStore<LynxTypes>(
		() => ({ activateOnFocus, loopFocus, rtl: direction.direction === "rtl" }),
		{ root: TabsRootContext.get("Tabs.List"), order: lynxPlatform.order },
	);
	list.connect();
	list.roving.connect();
	TabsListContext.set(list);
	// The tabs are the list's composite items.
	InCompositeContext.set(true);
</script>

<view {...rest} onlayoutchange={keepLayout} {@attach list.attachElement}
	>{@render children?.({ state: list.state })}</view
>
