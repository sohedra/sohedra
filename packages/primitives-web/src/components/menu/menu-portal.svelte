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
	import { MenuPortalContext, MenuRootContext } from "./menu-context.js";
	import type { MenuPortalProps } from "./menu-types.js";

	// 1. Props
	let {
		keepMounted = false,
		container,
		id,
		ref = $bindable(null),
		...rest
	}: MenuPortalProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Portal");
	const portal = new PopupPortalStore<WebTypes>(() => ({ keepMounted }), { popup: menu.popup });
	MenuPortalContext.set(portal);

	// 3. Shared behaviours
	// A press anywhere in the portal is inside the popups this one is nested in.
	const inside = useAncestorsInsideMarker(menu.popup);
	// The hidden owner of the portal sits where the Root is: under a menu or a menubar, whose roles
	// allow only some children, it is a group. A detached trigger doesn't move it.
	const ownerRole = $derived(
		menu.rootParent.type === "menu" || menu.rootParent.type === "menubar" ? "group" : undefined,
	);
</script>

<PopupPortal
	bind:ref
	state={portal.state}
	mounted={portal.mounted}
	{container}
	id={partId(id, sohedraId(uid))}
	inside={inside.props}
	{ownerRole}
	user={rest}
/>
