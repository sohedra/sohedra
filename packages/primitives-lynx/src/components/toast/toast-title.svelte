<!--
  @component
  A title that labels the toast. Renders a `<text>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext } from "./toast-context.js";
	import ToastText from "./toast-text.svelte";
	import type { ToastTitleProps, ToastTitleState } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: ToastTitleProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Title");

	// 4. Own wiring
	// Nothing to show renders nothing, unless a `render` snippet shows something of its own.
	const value = $derived(root.toast.title);
	const isShown = $derived(
		children !== undefined || rest.render !== undefined || (value != null && value !== ""),
	);
</script>

{#snippet body(args: { state: ToastTitleState })}
	{#if children}{@render children(args)}{:else}<ToastText {value} isInText />{/if}
{/snippet}

{#if isShown}
	<Part
		tag="text"
		bind:ref
		state={root.titleState}
		accessibility-heading={true}
		{body}
		user={rest}
	/>
{/if}
