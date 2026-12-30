<!--
  @component
  A layer above the app for the popup, at the renderer's root. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
	import { useTerminal } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { useAncestorsInsideMarker } from "../../foundation/dismiss/index.js";
	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PopupInternalBackdrop } from "../../foundation/popup-base/index.js";
	import { PortalPopup } from "../../foundation/portal/index.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import { useLiesInPortal } from "./dialog-popup-place.js";
	import type { DialogPortalProps } from "./dialog-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: DialogPortalProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Portal");
	const portal = new PopupPortalStore<OpenTUITypes>(() => ({ keepMounted }), {
		popup: dialog.popup,
	});
	DialogPortalContext.set(portal);

	// 3. Shared behaviours
	const inside = useAncestorsInsideMarker(dialog.popup);

	// 4. Own wiring
	const terminal = useTerminal();
	const liesInPortal = useLiesInPortal(dialog);
	/** A press on the internal backdrop closes the dialog. */
	const attachInternalBackdrop = (element: OpenTUIElement) => {
		dialog.setInternalBackdropElement(element);
		return () => dialog.setInternalBackdropElement(null);
	};
</script>

{#if portal.mounted}
	<PortalPopup>
		{#if dialog.internalBackdropMounted && dialog.popup.open}
			<PopupInternalBackdrop attach={attachInternalBackdrop} {...inside} />
		{/if}
		<!-- As wide as the screen for a popup placed right in it, whose lines break there. -->
		<Part
			bind:ref
			state={portal.state}
			width={liesInPortal() ? terminal.width : undefined}
			{...inside}
			user={rest}
			after={{ position: "absolute" }}
		/>
	</PortalPopup>
{/if}
