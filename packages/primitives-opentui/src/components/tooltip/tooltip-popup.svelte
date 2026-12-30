<!--
  @component
  A container for the tooltip contents. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { TooltipPositionerContext, TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipPopupProps } from "./tooltip-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: TooltipPopupProps = $props();

	// 2. Store and context
	const tooltip = TooltipRootContext.get("Tooltip.Popup");
	const positioner = TooltipPositionerContext.get("Tooltip.Popup");

	// 3. Shared behaviours
	const element = usePopupElement(tooltip.popup);
</script>

<Part bind:ref state={tooltip.popupState(positioner)} {@attach element.attach} user={rest} />
