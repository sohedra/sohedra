<!--
  @component
  A backdrop for the navigation menu popup. Renders a `<div>` element.
-->
<script lang="ts">
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { NavigationMenuRootContext } from "./navigation-menu-context.js";
	import type {
		NavigationMenuBackdropProps,
		NavigationMenuBackdropState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: NavigationMenuBackdropProps = $props();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Backdrop");
	const state: NavigationMenuBackdropState = $derived({
		open: store.popup.open,
		transitionStatus: store.popup.transitionStatus,
	});
</script>

<PopupBackdrop
	bind:ref
	{state}
	attrs={popupTransitionStateMapping}
	mounted={store.popup.mounted}
	passPointer={false}
	user={rest}
/>
