<!--
  @component
  Groups the individual tabs. Renders a `<box>` element.
-->
<script lang="ts">
	import type { Renderable } from "@opentui/core";
	import { TabsListStore } from "@sohedra/primitives-core/tabs";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import { usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { TabsListContext, TabsRootContext } from "./tabs-context.js";
	import { attachTabsListLayout } from "./tabs-list-layout.svelte.js";
	import type { TabsListProps } from "./tabs-types.js";

	// 1. Props
	let { activateOnFocus, loopFocus, children, ...rest }: TabsListProps = $props();

	// 2. Store and context
	// A terminal has no text direction to read: Left and Right keep their sides.
	const list = new TabsListStore<OpenTUITypes>(() => ({ activateOnFocus, loopFocus, rtl: false }), {
		root: TabsRootContext.get("Tabs.List"),
		order: usePlatform().order,
	});
	list.connect();
	list.roving.connect();
	TabsListContext.set(list);
	// The tabs are the list's composite items.
	InCompositeContext.set(true);

	// 4. Own wiring
	// Spread, as svelte-check lowercases an attribute written on an element.
	const layout = $derived({
		flexDirection: list.root.orientation === "vertical" ? ("column" as const) : ("row" as const),
	});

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

<box {...layout} {...rest} {@attach attach}>{@render children?.({ state: list.state })}</box>
