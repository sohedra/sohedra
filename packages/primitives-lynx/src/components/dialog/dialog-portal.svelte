<!--
  @component
  A layer above the page for the popup, in an `<overlay>` at the page's root. Renders a `<view>`
  element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import type { LynxTypes } from "../../foundation/kernel/index.js";
	import { PopupInternalBackdrop } from "../../foundation/popup-base/index.js";
	import { usePortalLayer } from "../../foundation/portal/index.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import type { DialogPortalProps, DialogPortalState } from "./dialog-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: DialogPortalProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Portal");
	const portal = new PopupPortalStore<LynxTypes>(() => ({ keepMounted }), {
		popup: dialog.popup,
	});
	DialogPortalContext.set(portal);

	// 3. Shared behaviours
	usePortalLayer<DialogPortalState>({
		get mounted() {
			return portal.mounted;
		},
		props: {
			popup: dialog.popup,
			get state() {
				return portal.state;
			},
			get user() {
				return rest;
			},
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			},
			before,
		},
	});

	// 4. Own wiring
	/** A tap on the internal backdrop closes the dialog. */
	const attachInternalBackdrop = (element: LynxElement) => {
		dialog.setInternalBackdropElement(element);
		return () => dialog.setInternalBackdropElement(null);
	};
</script>

<!-- What keeps the taps of a modal dialog from the page, until it is on its way out. -->
{#snippet before()}
	{#if dialog.internalBackdropMounted && dialog.popup.open}
		<PopupInternalBackdrop attach={attachInternalBackdrop} />
	{/if}
{/snippet}
