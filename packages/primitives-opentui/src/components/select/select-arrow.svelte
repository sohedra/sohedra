<!--
  @component
  Displays an element positioned against the select anchor. Renders a `<box>` element.
-->
<script lang="ts">
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import type { SelectArrowProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectArrowProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Arrow");
	const positioner = SelectPositionerContext.get("Select.Arrow");
</script>

<AnchoredArrow bind:ref state={select.arrowState(positioner)} {positioner} user={rest} />
