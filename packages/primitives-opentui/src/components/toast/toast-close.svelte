<!--
  @component
  Closes the toast when pressed. Renders a `<box>` element.
-->
<script lang="ts">
	import { useButton } from "../../foundation/button/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext } from "./toast-context.js";
	import type { ToastCloseProps } from "./toast-types.js";

	// 1. Props
	let { disabled = false, ref = $bindable(null), ...rest }: ToastCloseProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Close");

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled }));
</script>

<Part bind:ref state={root.closeState} onPress={root.close} user={rest} after={button.after} />
