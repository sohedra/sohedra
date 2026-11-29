<!--
  @component
  A heading that labels the drawer. Renders an `<h2>` element.
-->
<script lang="ts">
	import DialogTitle from "../dialog/dialog-title.svelte";
	import type { DrawerTitleProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerTitleProps = $props();
</script>

<DialogTitle bind:ref {...rest} />
