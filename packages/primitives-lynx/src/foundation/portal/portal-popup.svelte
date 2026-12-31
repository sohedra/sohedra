<!--
  A layer above the page for one popup, as a portal is on the web: an `<overlay>` at the page's root
  holding the portal's view, or that view alone in the page. Each popup has its own overlay: Lynx crashed (Android, 2026-12-11)
  removing an overlay nested in another's. The overlay lets a tap through wherever the popup isn't.
-->
<script lang="ts" generics="State extends object">
	import { systemInfo, type LynxEvent } from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import { markAncestorsInside, requestClose } from "../dismiss/index.js";
	import { leaveFieldset } from "../form/index.js";
	import { coverSize, isPhone, Part } from "../kernel/index.js";
	import { PopupLayerContext } from "../popup-base/index.js";
	import type { PortalPopupProps } from "./portal-types.js";

	let {
		popup,
		state,
		user,
		ref = $bindable(null),
		before,
		isPassive = false,
		isInPage = false,
	}: PortalPopupProps<State> = $props();

	// A phone's overlay handles a touch only inside its child's box, so the view fills the screen and
	// lets a tap through; a desktop's passes presses on, and that view would take them all.
	/** @workaround overlay-touch-area kind=lynx-limit delete-when="Lynx's overlay on Android and iOS passes a touch outside its child on, as on desktop" */
	const phone = isPhone();
	const cover = $derived(isPassive ? "width: 100vw; height: 100vh" : coverSize());
	const fill = $derived(
		phone || isPassive
			? `${cover}; overflow: visible`
			: "position: absolute; left: 0; top: 0; overflow: visible",
	);
	// A swipe on iOS may ask several times: once its popup closed, the rest isn't for the one below.
	// Android asks once, also through a closed popup kept mounted, for the popup or page below it.
	// A desktop asks for an Escape, which it also sends as the key that the popups hear.
	function onrequestclose(event: LynxEvent) {
		if (!phone) return;
		if (popup.open || systemInfo.platform !== "iOS") {
			requestClose(event);
		}
	}

	// A layer's popup never changes.
	const inside = markAncestorsInside(untrack(() => popup));
	const after = $derived({ "event-through": phone || isPassive || undefined });

	leaveFieldset();
	PopupLayerContext.set({
		get element() {
			return ref;
		},
		get isInPage() {
			return isInPage;
		},
	});
</script>

{#snippet body({ state }: { state: State })}
	{@render before?.()}{@render user.children?.({
		state,
	})}
{/snippet}

{#if isInPage}
	<!-- As large as the page, as Android scrolls nothing outside its parent's box. A tap goes to the page
	     below but on what says `pointer-events: auto`, and leaves the keyboard open. -->
	<Part
		bind:ref
		{state}
		ignore-focus
		style="position: absolute; left: 0; top: 0; width: 100vw; height: 100vh; overflow: visible; pointer-events: none"
		{...inside}
		{user}
		{body}
	/>
{:else}
	<!-- Hidden with a kept-mounted popup: on Android it is a window, which takes Back. -->
	<overlay
		visible={popup.mounted}
		events-pass-through
		ignore-focus={isPassive || undefined}
		class="layer"
		{onrequestclose}
	>
		<Part bind:ref {state} style={fill} {...inside} {user} {after} {body} />
	</overlay>
{/if}

<style>
	.layer {
		position: fixed;
		overflow: visible;
	}
</style>
