<!--
  @component
  A container for the contents of a toast. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext } from "./toast-context.js";
	import type { ToastContentProps } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToastContentProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Content");
</script>

<Part bind:ref state={root.contentState} user={rest} />
