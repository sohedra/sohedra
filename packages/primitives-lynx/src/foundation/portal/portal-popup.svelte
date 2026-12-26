<!--
  A layer above the page for one popup, as a portal is on the web: an `<overlay>` at the page's root
  holding the portal's view. Each popup has its own overlay: Lynx crashed (Android, 2026-12-11)
  removing an overlay nested in another's. The overlay lets a tap through wherever the popup isn't.
-->
<script lang="ts">
	import type { LynxElements } from "@sohedra/svelte-lynx";
	import type { Snippet } from "svelte";

	import { isPhone } from "../kernel/index.js";
	import { coverSize } from "./portal-cover.js";

	let { view, children }: { view: Omit<LynxElements["view"], "children">; children: Snippet } =
		$props();

	// A phone's overlay handles a touch only inside its child's box, so the view fills the screen and
	// lets a tap through; a desktop's passes presses on, and that view would take them all.
	/** @workaround overlay-touch-area kind=lynx-limit delete-when="Lynx's overlay on Android and iOS passes a touch outside its child on, as on desktop" */
	const phone = isPhone();
	const fill = phone
		? `${coverSize()}; overflow: visible`
		: "position: absolute; left: 0; top: 0; overflow: visible";
</script>

<overlay visible events-pass-through class="layer">
	<view
		{...view}
		style={[fill, view.style].filter(Boolean).join("; ")}
		event-through={phone || undefined}>{@render children()}</view
	>
</overlay>

<style>
	.layer {
		position: fixed;
		overflow: visible;
	}
</style>
