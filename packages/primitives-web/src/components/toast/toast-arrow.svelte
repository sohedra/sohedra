<!--
  @component
  Displays an element positioned against the toast anchor. Renders a `<div>` element.
-->
<script lang="ts">
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { toastArrowStateMapping } from "./toast-attributes.js";
	import { ToastPositionerContext } from "./toast-context.js";
	import type { ToastArrowProps } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToastArrowProps = $props();

	// 2. Store and context
	const anchored = ToastPositionerContext.get("Toast.Arrow");
</script>

<AnchoredArrow
	bind:ref
	state={anchored.arrowState}
	attrs={toastArrowStateMapping}
	positioner={anchored.positioner}
	user={rest}
/>
