<!--
  @component
  A layer above the app for the popup, at the renderer's root. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
	import { elementOf, mount, unmount, useRenderer } from "@sohedra/svelte-opentui";
	import { getAllContexts } from "svelte";

	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PortalPopup } from "../../foundation/portal/index.js";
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

	// 4. Own wiring
	// Boundary: an app that `render` started has its root element.
	const target = elementOf(useRenderer().root)!;
	const context = getAllContexts();
	// While mounted, the portal's box is drawn in a layer at the root, with this part's contexts.
	$effect(() => {
		if (!portal.mounted) return;
		const layer = mount(PortalPopup, { target, context, props: { children: body } });
		return () => void unmount(layer);
	});
</script>

{#snippet body()}
	<box {...rest} position="absolute">{@render children?.({ state: portal.state })}</box>
{/snippet}
