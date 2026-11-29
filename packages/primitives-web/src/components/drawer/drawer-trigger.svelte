<!--
  @component
  A button that opens the drawer. Renders a `<button>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import DialogTrigger from "../dialog/dialog-trigger.svelte";
	import type { DrawerTriggerProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerTriggerProps<Payload> = $props();
</script>

<DialogTrigger bind:ref {...rest} />
