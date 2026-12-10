<!--
  @component
  A link in the navigation menu that can be used to navigate to a different page or section.
  Renders an `<a>` element.
-->
<script lang="ts">
	import { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
	import type { CompositeItemMetadata } from "@sohedra/primitives-core/foundation/composite";
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import type { FocusEventHandler, MouseEventHandler } from "svelte/elements";

	import { CompositeRootContext, useRovingFocusItem } from "../../foundation/composite/index.js";
	import {
		createChangeEventDetails,
		mergePropsN,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { NavigationMenuRootContext } from "./navigation-menu-context.js";
	import { isOutsideMenuEvent } from "./navigation-menu-outside.js";
	import type {
		NavigationMenuLinkProps,
		NavigationMenuLinkState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let {
		active = false,
		closeOnClick = false,
		ref = $bindable(null),
		...rest
	}: NavigationMenuLinkProps = $props();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Link");
	const roving = CompositeRootContext.get("NavigationMenu.Link");
	const entry = new CollectionItem<WebTypes, CompositeItemMetadata>(() => ({ metadata: null }), {
		collection: roving.collection,
	});
	const state: NavigationMenuLinkState = $derived({ active });

	// 3. Shared behaviours
	// The link is an item of the list's or the content's roving tab stop.
	const item = useRovingFocusItem({ roving, entry });

	// 4. Own wiring
	// A press closes the menu when the link asks for it.
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		if (closeOnClick) {
			store.setValue(null, createChangeEventDetails(REASONS.linkPress, event));
		}
	};

	// Focus leaving the menu closes it.
	const onfocusout: FocusEventHandler<HTMLElement> = (event) => {
		if (
			store.popup.positionerElement &&
			store.popup.popupElement &&
			isOutsideMenuEvent(
				store,
				event.currentTarget as Element,
				event.relatedTarget as Element | null,
			)
		) {
			store.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
		}
	};

	// A link stays in the tab order: it takes no roving tab index.
	const own = $derived.by(() => {
		const { tabindex: _tabindex, ...itemProps } = item.props;
		return mergePropsN([itemProps, { onclick, onfocusout }]);
	});
</script>

<Part tag="a" bind:ref {state} {...own} aria-current={active ? "page" : undefined} user={rest} />
