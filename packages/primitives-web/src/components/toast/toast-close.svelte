<!--
  @component
  Closes the toast when clicked. Renders a `<button>` element.
-->
<script lang="ts">
	import type { FocusEventHandler, MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext } from "./toast-context.js";
	import { toastFocusSource } from "./toast-focus.js";
	import type { ToastCloseProps } from "./toast-types.js";

	// 1. Props
	let {
		disabled = false,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: ToastCloseProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Close");

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: disabled ?? false, native: nativeButton }));

	// 4. Own wiring
	// Hidden from assistive technology while the stack is collapsed, unless it has focus.
	let hasFocus = $state(false);

	const onclick: MouseEventHandler<HTMLElement> = () => {
		root.close(toastFocusSource(root.provider));
	};

	const onfocus: FocusEventHandler<HTMLElement> = () => {
		hasFocus = true;
	};

	const onblur: FocusEventHandler<HTMLElement> = () => {
		hasFocus = false;
	};
</script>

<Part
	tag="button"
	bind:ref
	state={root.closeState}
	aria-hidden={!root.expanded && !hasFocus ? "true" : "false"}
	{onclick}
	{onfocus}
	{onblur}
	user={rest}
	after={button.after}
/>
