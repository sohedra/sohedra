<!--
  @component
  Groups the individual tabs. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxNode } from "@sohedra/lynx/elements";
	import { TabsListStore } from "@sohedra/primitives-core/tabs";

	import {
		DirectionContext,
		keepLayout,
		lynxPlatform,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { TabsListContext, TabsRootContext } from "./tabs-context.js";
	import { attachTabsListLayout } from "./tabs-list-layout.svelte.js";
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

	// 4. Own wiring
	const layoutWatch = attachTabsListLayout(list);

	function attach(node: LynxNode) {
		const release = layoutWatch(node);
		const detach = list.roving.attachRoot(() => false);
		return () => {
			detach();
			release();
		};
	}
</script>

<view {...rest} onlayoutchange={keepLayout} {@attach attach}
	>{@render children?.({ state: list.state })}</view
>
