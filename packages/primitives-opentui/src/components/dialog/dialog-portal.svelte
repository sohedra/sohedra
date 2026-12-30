<!--
  @component
  A layer above the app for the popup, at the renderer's root. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PopupInternalBackdrop } from "../../foundation/popup-base/index.js";
	import { PortalPopup } from "../../foundation/portal/index.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import type { DialogPortalProps } from "./dialog-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: DialogPortalProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Portal");
	const portal = new PopupPortalStore<OpenTUITypes>(() => ({ keepMounted }), {
		popup: dialog.popup,
	});
	DialogPortalContext.set(portal);

	// 4. Own wiring
	/** A press on the internal backdrop closes the dialog. */
	const attachInternalBackdrop = (element: OpenTUIElement) => {
		dialog.setInternalBackdropElement(element);
		return () => dialog.setInternalBackdropElement(null);
	};
</script>

{#if portal.mounted}
	<PortalPopup>
		{#if dialog.internalBackdropMounted}
			<PopupInternalBackdrop attach={attachInternalBackdrop} />
		{/if}
		<Part bind:ref state={portal.state} user={rest} after={{ position: "absolute" }} />
	</PortalPopup>
{/if}
