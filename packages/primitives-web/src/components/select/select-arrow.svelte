<!--
  @component
  Displays an element positioned against the select popup anchor. Renders a `<div>` element,
  except while the selected item is aligned with the trigger.
-->
<script lang="ts">
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import type { SelectArrowProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectArrowProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Arrow");
	const positioner = SelectPositionerContext.get("Select.Arrow");
</script>

{#if !select.alignItemWithTriggerActive}
	<AnchoredArrow
		bind:ref
		state={select.arrowState(positioner)}
		attrs={popupStateMapping}
		{positioner}
		user={rest}
	/>
{/if}
