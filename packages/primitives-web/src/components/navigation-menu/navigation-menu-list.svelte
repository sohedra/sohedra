<!--
  @component
  Contains a list of navigation menu items. Renders a `<ul>` element.
-->
<script lang="ts">
	import {
		type CompositeItemMetadata,
		RovingFocus,
	} from "@sohedra/primitives-core/foundation/composite";
	import { isOrientationKey } from "@sohedra/primitives-core/navigation-menu";
	import type { KeyboardEventHandler } from "svelte/elements";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import { CompositeRootContext, useRovingFocusRoot } from "../../foundation/composite/index.js";
	import {
		useDismissPopup,
		useDismissRoot,
		useDismissTrigger,
	} from "../../foundation/dismiss/index.js";
	import { useHoverPopup } from "../../foundation/hover/index.js";
	import {
		closest,
		DirectionContext,
		getTarget,
		mergePropsN,
		Part,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { NAVIGATION_MENU_TRIGGER_ATTRIBUTE } from "./navigation-menu-attributes.js";
	import {
		NavigationMenuDismissContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import { pointerBlockScope } from "./navigation-menu-outside.js";
	import type {
		NavigationMenuListProps,
		NavigationMenuListState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: NavigationMenuListProps = $props();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.List");
	const direction = DirectionContext.current();
	// A top-level list is a roving tab stop; a nested one leaves the arrows to its Content's.
	const roving = store.popup.nested
		? null
		: new RovingFocus<WebTypes, CompositeItemMetadata>(
				() => ({
					rtl: direction.direction === "rtl",
					disabled: false,
					orientation: store.orientation,
					loopFocus: false,
				}),
				{ order: webPlatform.order, modifierKeys: [] },
			);
	if (roving) {
		CompositeRootContext.set(roving);
		InCompositeContext.set(true);
	}
	const state: NavigationMenuListState = $derived(store.listState);

	// 3. Shared behaviours
	const rovingRoot = roving ? useRovingFocusRoot(roving) : null;
	// Escape and presses outside close the menu; a press on a trigger is never outside it.
	useDismissRoot(store.popup, {
		dismissible: (event) =>
			closest(getTarget(event) as Element | null, `[${NAVIGATION_MENU_TRIGGER_ATTRIBUTE}]`) ===
			null,
	});
	const dismissPopup = useDismissPopup(store.popup);
	const dismissTrigger = useDismissTrigger(() => ({ popup: store.popup }));
	NavigationMenuDismissContext.set({
		get props() {
			return store.hasActiveContext ? dismissTrigger.props : undefined;
		},
	});
	// Hovering the popup keeps it open; the pointer's way to it blocks the list.
	useHoverPopup(store.popup, () => ({
		enabled: store.popup.hoverPopupEnabled,
		closeDelay: store.popup.closeDelay,
		floatingElement: store.floatingElement,
		pointerBlockScope: pointerBlockScope(
			store.popup.anchorElement,
			store.popup.nested,
			store.popup.positionerElement != null,
		),
	}));

	// 4. Own wiring
	// The top-level list keeps its orientation's arrows to itself.
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (isOrientationKey(store.orientation, event.key)) {
			event.stopPropagation();
		}
	};

	const own = $derived(
		mergePropsN([
			rovingRoot?.props,
			store.hasActiveContext ? dismissPopup.props : undefined,
			store.popup.nested ? undefined : { onkeydown },
		]),
	);
</script>

<Part tag="ul" bind:ref {state} {...own} user={rest} />
