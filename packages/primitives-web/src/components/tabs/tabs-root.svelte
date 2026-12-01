<!--
  @component
  Groups the tabs and the corresponding panels. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { TabPlacement } from "@sohedra/primitives-core/tabs";

	/** Where a tab sits: its bounding rectangle's left and top. */
	function placement(tab: Element): TabPlacement {
		const { left, top } = tab.getBoundingClientRect();
		return { left, top };
	}
</script>

<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { TabsStore } from "@sohedra/primitives-core/tabs";

	import { observeOrder } from "../../foundation/collection/index.js";
	import {
		fallbackEvent,
		Part,
		webPlatform,
		type WebTypes,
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
	const tabs = new TabsStore<WebTypes>(() => ({ defaultValue, onValueChange, orientation }), {
		value: bound(
			() => value,
			(next) => (value = next),
		),
		placement,
		changeEvent: fallbackEvent,
		order: webPlatform.order,
	});
	tabs.connect();
	TabsRootContext.set(tabs);

	// 3. Shared behaviours
	tabs.panels.connectOrder(observeOrder);
</script>

<Part tag="div" bind:ref state={tabs.state} attrs={tabsStateMapping} user={rest} />
