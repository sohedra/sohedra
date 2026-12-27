<!--
  @component
  Indicates whether the checkbox item is ticked. Renders a `<box>` element.
-->
<script lang="ts">
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { usePlatform } from "../../foundation/kernel/index.js";
	import { MenuCheckboxItemContext } from "./menu-context.js";
	import type { MenuCheckboxItemIndicatorProps } from "./menu-types.js";

	// 1. Props
	let {
		keepMounted = false,
		ref = $bindable(null),
		...rest
	}: MenuCheckboxItemIndicatorProps = $props();

	// 2. Store and context
	const item = MenuCheckboxItemContext.get("Menu.CheckboxItemIndicator");
	const indicator = new IndicatorStore(() => ({ shown: item.checked }), {
		scheduler: usePlatform().scheduler,
		waitsForExit: true,
	});
	indicator.connect();
</script>

<Indicator bind:ref {indicator} state={item.indicatorState(indicator)} {keepMounted} user={rest} />
