<!--
  A layer above the page for one popup, as a portal is on the web. Each popup
  has its own `<overlay>` at the page's root: Lynx crashed (Android, 2026-12-11) removing an overlay
  nested in another's. The overlay lets a tap through wherever the popup isn't.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();
</script>

<overlay visible events-pass-through class="layer">
	<view class="viewport" event-through>{@render children()}</view>
</overlay>

<style>
	.layer {
		position: fixed;
		overflow: visible;
	}
	/* The overlay handles a touch only inside its child's box, so the child fills the screen and lets
	   a tap through; the popup in it does not. */
	.viewport {
		width: 100vw;
		height: 100vh;
		overflow: visible;
	}
</style>
