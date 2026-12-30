<!--
  @component
  Displays an element positioned against the combobox's anchor. Renders a `<box>` element.
-->
<script lang="ts">
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { ComboboxPositionerContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxArrowProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxArrowProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Arrow");
	const positioner = ComboboxPositionerContext.get("Combobox.Arrow");
</script>

<AnchoredArrow bind:ref state={combobox.arrowState(positioner)} {positioner} user={rest} />
