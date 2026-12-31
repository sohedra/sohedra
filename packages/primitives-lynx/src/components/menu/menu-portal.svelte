<!--
  @component
  A layer above the page for the popup, in an `<overlay>` at the page's root. Renders a `<view>`
  element.
-->
<script lang="ts">
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import type { LynxTypes } from "../../foundation/kernel/index.js";
	import { usePortalLayer } from "../../foundation/portal/index.js";
	import { MenuPortalContext, MenuRootContext } from "./menu-context.js";
	import type { MenuPortalProps, MenuPortalState } from "./menu-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: MenuPortalProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Portal");
	const portal = new PopupPortalStore<LynxTypes>(() => ({ keepMounted }), {
		popup: menu.popup,
	});
	MenuPortalContext.set(portal);

	// 3. Shared behaviours
	usePortalLayer<MenuPortalState>({
		get mounted() {
			return portal.mounted;
		},
		props: {
			popup: menu.popup,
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
