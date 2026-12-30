<!--
  @component
  A layer above the app for the popup, at the renderer's root. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PortalPopup } from "../../foundation/portal/index.js";
	import { TooltipPortalContext, TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipPortalProps } from "./tooltip-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: TooltipPortalProps = $props();

	// 2. Store and context
	const tooltip = TooltipRootContext.get("Tooltip.Portal");
	const portal = new PopupPortalStore<OpenTUITypes>(() => ({ keepMounted }), {
		popup: tooltip.popup,
	});
	TooltipPortalContext.set(portal);
</script>

{#if portal.mounted}
	<PortalPopup>
		<Part bind:ref state={portal.state} user={rest} after={{ position: "absolute" }} />
	</PortalPopup>
{/if}
