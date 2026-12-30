<!--
  @component
  What a toast shows: its text, or the snippet it was given. Private to the toast's parts.
-->
<script lang="ts">
	import type { ToastContentValue } from "./toast-types.js";

	// 1. Props
	let {
		value,
		isInText = false,
	}: {
		value: unknown;
		/** Whether it is drawn in a `<text>` already. */
		isInText?: boolean;
	} = $props();

	// Boundary: a toast's content is typed `unknown` in core; an app gives text or a snippet.
	const content = $derived(value as ToastContentValue);
</script>

{#if typeof content === "function"}{@render content()}{:else if content != null}{#if isInText}{content}{:else}<text
			>{content}</text
		>{/if}{/if}
