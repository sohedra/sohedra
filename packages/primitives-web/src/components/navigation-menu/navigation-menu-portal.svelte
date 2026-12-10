<!--
  @component
  A portal element that moves the popup to a different part of the DOM. By default, the portal
  element is appended to `<body>`. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import { useAncestorsInsideMarker } from "../../foundation/dismiss/index.js";
	import type { WebTypes } from "../../foundation/kernel/index.js";
	import { PopupPortal } from "../../foundation/portal/index.js";
	import {
		NavigationMenuPortalContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import type { NavigationMenuPortalProps } from "./navigation-menu-types.js";

	// 1. Props
	let {
		keepMounted = false,
		container,
		id,
		ref = $bindable(null),
		...rest
	}: NavigationMenuPortalProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Portal");
	const portal = new PopupPortalStore<WebTypes>(() => ({ keepMounted }), { popup: store.popup });
	NavigationMenuPortalContext.set(portal);

	// 3. Shared behaviours
	const inside = useAncestorsInsideMarker(store.popup);
</script>

<!-- The menu moves focus across the portal with its own guards. -->
<PopupPortal
	bind:ref
	state={portal.state}
	mounted={portal.mounted}
	{container}
	managesFocus={false}
	id={partId(id, sohedraId(uid))}
	inside={inside.props}
	user={rest}
/>
