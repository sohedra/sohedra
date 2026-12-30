<!--
  @component
  Provides a shared delay for multiple tooltips. The grouping logic ensures that once a tooltip
  becomes visible, the adjacent tooltips will be shown instantly. Doesn't render its own HTML
  element.
-->
<script lang="ts">
	import { TOOLTIP_GROUP_TIMEOUT, TooltipDelayGroup } from "@sohedra/primitives-core/tooltip";

	import { usePlatform } from "../../foundation/kernel/index.js";
	import { TooltipProviderContext } from "./tooltip-context.js";
	import type { TooltipProviderProps } from "./tooltip-types.js";

	// 1. Props
	let {
		delay,
		closeDelay,
		timeout = TOOLTIP_GROUP_TIMEOUT,
		children,
	}: TooltipProviderProps = $props();

	// 2. Store and context
	const group = new TooltipDelayGroup(() => ({ delay, closeDelay, timeout }), {
		scheduler: usePlatform().scheduler,
	});
	group.connect();
	TooltipProviderContext.set(group);
</script>

{@render children?.()}
