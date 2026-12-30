<!--
  @component
  Groups the tabs and the corresponding panels. Renders a `<box>` element.
-->
<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { type TabPlacement, TabsStore } from "@sohedra/primitives-core/tabs";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import {
		DirectionContext,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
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
	/** Where a tab sits, by its turn: one that the app adds and selects at once has no cell yet. */
	function placement(tab: OpenTUIElement): TabPlacement {
		const index = tabs.tabs.findIndex(({ element }) => element === tab);
		return { left: direction.direction === "rtl" ? -index : index, top: index };
	}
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
