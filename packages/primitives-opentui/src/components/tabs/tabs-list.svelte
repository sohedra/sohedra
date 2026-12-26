<!--
  @component
  Groups the individual tabs. Renders a `<box>` element.
-->
<script lang="ts">
	import type { Renderable } from "@opentui/core";
	import { TabsListStore } from "@sohedra/primitives-core/tabs";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import {
		DirectionContext,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { TabsListContext, TabsRootContext } from "./tabs-context.js";
	import { attachTabsListLayout } from "./tabs-list-layout.svelte.js";
	import type { TabsListProps } from "./tabs-types.js";

	// 1. Props
	let { activateOnFocus, loopFocus, children, ...rest }: TabsListProps = $props();

	// 2. Store and context
	const direction = DirectionContext.current();
	const rtl = $derived(direction.direction === "rtl");
	const list = new TabsListStore<OpenTUITypes>(() => ({ activateOnFocus, loopFocus, rtl }), {
		root: TabsRootContext.get("Tabs.List"),
		order: usePlatform().order,
	});
	list.connect();
	list.roving.connect();
	TabsListContext.set(list);
	// The tabs are the list's composite items.
	InCompositeContext.set(true);

	// 4. Own wiring
	// OpenTUI lays a row out left to right only, so a list that reads the other way is reversed.
	const row = $derived(rtl ? "row-reverse" : "row");
	const layoutWatch = attachTabsListLayout(list);

	function attach(node: OpenTUIElement) {
		const release = layoutWatch(node);
		// Boundary: the list is a box, whose renderable says whether it is shown.
		const detach = list.roving.attachRoot(
			() => (node.renderable as Renderable | null)?.visible === false,
		);
		return () => {
			detach();
			release();
		};
	}
</script>

<box
	flexDirection={list.root.orientation === "vertical" ? "column" : row}
	{...rest}
	{@attach attach}>{@render children?.({ state: list.state })}</box
>
