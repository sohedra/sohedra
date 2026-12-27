<!--
  @component
  A container for the contents of a toast. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext, ToastRootMeasureContext } from "./toast-context.js";
	import type { ToastContentProps } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToastContentProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Content");
	const measure = ToastRootMeasureContext.get("Toast.Content");

	// 4. Own wiring
	// The toast is as high as its content while this part is mounted: the Root's own height may be the
	// stack's.
	$effect(() => measure.claimContent());
</script>

<Part
	bind:ref
	state={root.contentState}
	onlayoutchange={({ detail }) => measure.contentMeasured(detail.height)}
	user={rest}
/>
