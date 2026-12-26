<!--
  @component
  Groups the tabs and the corresponding panels. Renders a `<box>` element.
-->
<script module lang="ts">
	import type { Renderable } from "@opentui/core";
	import type { TabPlacement } from "@sohedra/primitives-core/tabs";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	/** Where a tab sits: its cell's column and row. */
	function placement(tab: OpenTUIElement): TabPlacement {
		// Boundary: a tab is a box, whose renderable has a place once it is drawn.
		const renderable = tab.renderable as Renderable | null;
		return { left: renderable?.x ?? 0, top: renderable?.y ?? 0 };
	}
</script>

<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { TabsStore } from "@sohedra/primitives-core/tabs";

	import { Part, usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { TabsRootContext } from "./tabs-context.js";
	import type { TabsRootProps } from "./tabs-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		orientation,
		ref = $bindable(null),
		...rest
	}: TabsRootProps = $props();

	// 2. Store and context
	const tabs = new TabsStore<OpenTUITypes>(() => ({ defaultValue, onValueChange, orientation }), {
		value: bound(
			() => value,
			(next) => (value = next),
		),
		placement,
		platform: usePlatform(),
	});
	tabs.connect();
	TabsRootContext.set(tabs);
</script>

<Part bind:ref state={tabs.state} user={rest} />
