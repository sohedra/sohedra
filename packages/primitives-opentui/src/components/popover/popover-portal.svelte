<!--
  @component
  A layer above the app for the popup, at the renderer's root. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
	import { Portal } from "@sohedra/svelte-opentui";

	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PopoverPortalContext, PopoverRootContext } from "./popover-context.js";
	import type { PopoverPortalProps } from "./popover-types.js";

	// 1. Props
	let { keepMounted = false, children, ...rest }: PopoverPortalProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Portal");
	const portal = new PopupPortalStore<OpenTUITypes>(() => ({ keepMounted }), {
		popup: popover.popup,
	});
	PopoverPortalContext.set(portal);
</script>

{#if portal.mounted}
	<Portal>
		<box {...rest} position="absolute">{@render children?.({ state: portal.state })}</box>
	</Portal>
{/if}
