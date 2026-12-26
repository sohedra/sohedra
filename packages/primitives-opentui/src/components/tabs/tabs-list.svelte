<!--
  @component
  Groups the individual tabs. Renders a `<box>` element.
-->
<script lang="ts">
	import type { Renderable } from "@opentui/core";
	import { TabsListStore } from "@sohedra/primitives-core/tabs";
	import { useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import {
		DirectionContext,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { TabsListContext, TabsRootContext } from "./tabs-context.js";
	import type { TabsListProps } from "./tabs-types.js";

	// 1. Props
	let { activateOnFocus, loopFocus, ref = $bindable(null), ...rest }: TabsListProps = $props();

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
	const { root } = useRenderer();

	function attach(node: OpenTUIElement) {
		const release = list.attachElement(node);
		// A tab that moves without a new size (a reversed row, another gap) sends nothing itself, and
		// OpenTUI reports a new layout on its root alone.
		root.on("layout-changed", list.layoutChanged);
		// Boundary: the list is a box, whose renderable says whether it is shown.
		const detach = list.roving.attachRoot(
			() => (node.renderable as Renderable | null)?.visible === false,
		);
		return () => {
			detach();
			root.off("layout-changed", list.layoutChanged);
			release();
		};
	}
</script>

<Part
	bind:ref
	state={list.state}
	flexDirection={list.root.orientation === "vertical" ? "column" : row}
	{@attach attach}
	user={rest}
/>
