<!--
  @component
  A description that describes the toast. Renders a `<text>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext } from "./toast-context.js";
	import ToastText from "./toast-text.svelte";
	import type { ToastDescriptionProps, ToastDescriptionState } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: ToastDescriptionProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Description");

	// 4. Own wiring
	// Nothing to show renders nothing, unless a `render` snippet shows something of its own.
	const value = $derived(root.toast.description);
	const isShown = $derived(
		children !== undefined || rest.render !== undefined || (value != null && value !== ""),
	);
</script>

{#snippet body(args: { state: ToastDescriptionState })}
	{#if children}{@render children(args)}{:else}<ToastText {value} isInText />{/if}
{/snippet}

{#if isShown}
	<Part tag="text" bind:ref state={root.descriptionState} {body} user={rest} />
{/if}
