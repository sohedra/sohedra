<!--
  @component
  A button that closes the drawer. Renders a `<button>` element.
-->
<script lang="ts">
	import DialogClose from "../dialog/dialog-close.svelte";
	import type { DrawerCloseProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerCloseProps = $props();
</script>

<DialogClose bind:ref {...rest} />
