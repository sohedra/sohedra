<!--
  @component
  Groups the tabs and the corresponding panels. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { TabPlacement } from "@sohedra/primitives-core/tabs";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { layout } from "../../foundation/kernel/index.js";

	/** Where a tab sits: the box Lynx last reported for it. */
	function placement(tab: LynxElement): TabPlacement {
		const box = layout.get(tab);
		return { left: box?.x ?? 0, top: box?.y ?? 0 };
	}
</script>

<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { TabsStore } from "@sohedra/primitives-core/tabs";

	import { lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
	import { TabsRootContext } from "./tabs-context.js";
	import type { TabsRootProps } from "./tabs-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		orientation,
		children,
		...rest
	}: TabsRootProps = $props();

	// 2. Store and context
	const tabs = new TabsStore<LynxTypes>(() => ({ defaultValue, onValueChange, orientation }), {
		value: bound(
			() => value,
			(next) => (value = next),
		),
		placement,
		platform: lynxPlatform,
	});
	tabs.connect();
	TabsRootContext.set(tabs);
</script>

<view {...rest}>{@render children?.({ state: tabs.state })}</view>
