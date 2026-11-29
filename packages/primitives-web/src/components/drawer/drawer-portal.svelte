<!--
  @component
  A portal element that moves the popup to a different part of the DOM. By default, the portal
  element is appended to `<body>`. Renders a `<div>` element.
-->
<script lang="ts">
	import DialogPortal from "../dialog/dialog-portal.svelte";
	import type { DrawerPortalProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerPortalProps = $props();
</script>

<DialogPortal bind:ref {...rest} />
