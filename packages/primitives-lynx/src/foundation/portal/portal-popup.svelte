<!--
  A layer above the page for one popup, as a portal is on the web. Each popup
  has its own `<overlay>` at the page's root: Lynx crashed (Android, 2026-12-11) removing an overlay
  nested in another's. The overlay lets a tap through wherever the popup isn't.
-->
<script lang="ts" module>
	import { systemInfo, type PlatformType } from "@sohedra/lynx/host";

	// A phone's overlay handles a touch only inside its child's box, so the child fills the screen
	// and lets a tap through; a desktop's passes presses on, and that child would take them all.
	/** @workaround overlay-touch-area kind=lynx-limit delete-when="Lynx's overlay on Android and iOS passes a touch outside its child on, as on desktop" */
	const PHONES: readonly PlatformType[] = ["Android", "iOS", "Harmony"];
</script>

<script lang="ts">
	import type { Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();

	const phone = PHONES.includes(systemInfo.current.platform);
</script>

<overlay visible events-pass-through class="layer">
	{#if phone}
		<view class="viewport" event-through>{@render children()}</view>
	{:else}
		{@render children()}
	{/if}
</overlay>

<style>
	.layer {
		position: fixed;
		overflow: visible;
	}
	.viewport {
		width: 100vw;
		height: 100vh;
		overflow: visible;
	}
</style>
