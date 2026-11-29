<!--
  @component
  A paragraph with additional information about the drawer. Renders a `<p>` element.
-->
<script lang="ts">
	import DialogDescription from "../dialog/dialog-description.svelte";
	import type { DrawerDescriptionProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerDescriptionProps = $props();
</script>

<DialogDescription bind:ref {...rest} />
