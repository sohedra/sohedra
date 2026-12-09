<!--
  The controlled `App`s around TestMenu: the parent owns `open` (`open` + `onOpenChange:
  setOpen` is `bind:open`). `showButton` adds the "Show" button that opens the menu from
  outside.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import TestMenu from "./menu-root-b-test-menu.svelte";

	let {
		showButton = false,
		...menuProps
	}: { showButton?: boolean } & Omit<ComponentProps<typeof TestMenu>, "open"> = $props();

	let open = $state(false);
</script>

{#if showButton}
	<button type="button" onclick={() => (open = true)}>Show</button>
{/if}
<TestMenu bind:open {...menuProps} />
