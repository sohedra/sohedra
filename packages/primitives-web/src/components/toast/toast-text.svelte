<!--
  @component
  A toast's title, description or action content as the toast manager was given it: text, or a
  snippet. Renders no element.
-->
<script lang="ts">
	import type { ToastContentValue } from "./toast-types.js";

	// 1. Props
	let { value }: { value: unknown } = $props();

	// Boundary: a toast's content is typed `unknown` in core; the web gives text or a snippet.
	const content = $derived(value as ToastContentValue);
</script>

{#if typeof content === "function"}{@render content()}{:else if content != null}{content}{/if}
