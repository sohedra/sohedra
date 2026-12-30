<!--
  @component
  Displays an element positioned against the combobox's anchor. Renders a `<view>` element.
-->
<script lang="ts">
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { ComboboxPositionerContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxArrowProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxArrowProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Arrow");
	const positioner = ComboboxPositionerContext.get("Combobox.Arrow");
</script>

<AnchoredArrow
	bind:ref
	state={combobox.arrowState(positioner)}
	attrs={popupStateMapping}
	{positioner}
	user={rest}
/>
