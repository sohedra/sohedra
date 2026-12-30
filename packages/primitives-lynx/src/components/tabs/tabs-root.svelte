<!--
  @component
  Groups the tabs and the corresponding panels. Renders a `<view>` element.
-->
<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { type TabPlacement, TabsStore } from "@sohedra/primitives-core/tabs";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		DirectionContext,
		lynxPlatform,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { tabsStateMapping } from "./tabs-attributes.js";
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
	const direction = DirectionContext.current();
	/**
	 * Where a tab sits, by its turn: the boxes Lynx reported of two tabs may be from before and after a
	 * scroll.
	 */
	function placement(tab: LynxElement): TabPlacement {
		const index = tabs.tabs.findIndex(({ element }) => element === tab);
		return { left: direction.direction === "rtl" ? -index : index, top: index };
	}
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

<Part bind:ref state={tabs.state} attrs={tabsStateMapping} user={rest} />
