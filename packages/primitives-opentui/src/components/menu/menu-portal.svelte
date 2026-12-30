<!--
  @component
  A layer above the app for the popup, at the renderer's root. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PortalPopup } from "../../foundation/portal/index.js";
	import { MenuPortalContext, MenuRootContext } from "./menu-context.js";
	import type { MenuPortalProps } from "./menu-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: MenuPortalProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Portal");
	const portal = new PopupPortalStore<OpenTUITypes>(() => ({ keepMounted }), {
		popup: menu.popup,
	});
	MenuPortalContext.set(portal);
</script>

{#if portal.mounted}
	<PortalPopup>
		<Part bind:ref state={portal.state} user={rest} after={{ position: "absolute" }} />
	</PortalPopup>
{/if}
