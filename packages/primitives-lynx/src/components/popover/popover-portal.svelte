<!--
  @component
  A layer above the page for the popup, in an `<overlay>` at the page's root. Renders a `<view>`
  element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import type { LynxTypes } from "../../foundation/kernel/index.js";
	import { usePortalLayer } from "../../foundation/portal/index.js";
	import { PopoverPortalContext, PopoverRootContext } from "./popover-context.js";
	import type { PopoverPortalProps, PopoverPortalState } from "./popover-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: PopoverPortalProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Portal");
	const portal = new PopupPortalStore<LynxTypes>(() => ({ keepMounted }), {
		popup: popover.popup,
	});
	PopoverPortalContext.set(portal);

	// 3. Shared behaviours
	usePortalLayer<PopoverPortalState>({
		get mounted() {
			return portal.mounted;
		},
		props: {
			popup: popover.popup,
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
		},
	});
</script>
