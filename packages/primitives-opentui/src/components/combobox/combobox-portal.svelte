<!--
  @component
  A layer above the app for the popup, at the renderer's root. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PortalPopup } from "../../foundation/portal/index.js";
	import { ComboboxPortalContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxPortalProps } from "./combobox-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: ComboboxPortalProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Portal");
	const portal = new PopupPortalStore<OpenTUITypes>(() => ({ keepMounted }), {
		// Also mounted, hidden, once the trigger had focus: typing on it chooses an item.
		popup: {
			get mounted() {
				return combobox.portalMounted;
			},
		},
	});
	ComboboxPortalContext.set(portal);
</script>

{#if portal.mounted}
	<PortalPopup>
		<Part bind:ref state={portal.state} user={rest} after={{ position: "absolute" }} />
	</PortalPopup>
{/if}
