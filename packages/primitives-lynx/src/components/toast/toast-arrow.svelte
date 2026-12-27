<!--
  @component
  Displays an element positioned against the toast anchor. Renders a `<view>` element.
-->
<script lang="ts">
	import { AnchoredArrow } from "../../foundation/position/index.js";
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
	attrs={{}}
	positioner={anchored.positioner}
	user={rest}
/>
