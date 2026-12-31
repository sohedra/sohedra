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
		flexDirectionOf,
		onLayoutChange,
		Part,
		scrollIntoView,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { TabsListContext, TabsRootContext } from "./tabs-context.js";
	import type { TabsListProps } from "./tabs-types.js";

	// 1. Props
	let { activateOnFocus, loopFocus, ref = $bindable(null), ...rest }: TabsListProps = $props();

	// 2. Store and context
	const renderer = useRenderer();
	const { order, scheduler } = usePlatform();
	const direction = DirectionContext.current();
	const rtl = $derived(direction.direction === "rtl");
	const list = new TabsListStore<OpenTUITypes>(() => ({ activateOnFocus, loopFocus, rtl }), {
		root: TabsRootContext.get("Tabs.List"),
		order,
	});
	list.connect();
	list.roving.connect();
	TabsListContext.set(list);
	// The tabs are the list's composite items.
	InCompositeContext.set(true);

	// 4. Own wiring
	function attach(node: OpenTUIElement) {
		const release = list.attachElement(node);
		// A tab that moves without a new size (a reversed row, another gap) sends nothing itself, and
		// OpenTUI reports a new layout on its root alone.
		const stopMeasuring = onLayoutChange(renderer, list.layoutChanged);
		// Boundary: the list is a box, whose renderable says whether it is shown.
		const detach = list.roving.attachRoot(
			() => (node.renderable as Renderable | null)?.visible === false,
		);
		// The active tab of a long list comes into view, once it has its place. The page stays where it is.
		const stopRevealing = list.roving.events.on("reveal", (index) =>
			scheduler.frame(() => {
				const tab = list.roving.collection.elementAt(index);
				if (tab) {
					scrollIntoView(tab, node);
				}
			}),
		);
		return () => {
			detach();
			stopRevealing();
			stopMeasuring();
			release();
		};
	}
</script>

<Part
	bind:ref
	state={list.state}
	flexDirection={flexDirectionOf(list.root.orientation, rtl)}
	{@attach attach}
	user={rest}
/>
