<!--
  @component
  A layer above the page for the popup, in an `<overlay>` at the page's root. Renders a `<view>`
  element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import type { LynxTypes } from "../../foundation/kernel/index.js";
	import { usePortalLayer } from "../../foundation/portal/index.js";
	import { ComboboxPortalContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxPortalProps, ComboboxPortalState } from "./combobox-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: ComboboxPortalProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Portal");
	const portal = new PopupPortalStore<LynxTypes>(() => ({ keepMounted }), {
		// Also mounted, hidden, once the trigger had focus: typing on it chooses an item.
		popup: {
			get mounted() {
				return combobox.portalMounted;
			},
		},
	});
	ComboboxPortalContext.set(portal);

	// 3. Shared behaviours
	// An input outside the popup has the phone's keyboard meanwhile, so the popup is drawn in its page.
	usePortalLayer<ComboboxPortalState>({
		get mounted() {
			return portal.mounted;
		},
		props: {
			popup: combobox.popup,
			get state() {
				return portal.state;
			},
			get isInPage() {
				return !combobox.inputInsidePopup;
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
		},
	});
</script>
