<!--
  @component
  A portal element that moves the popup to a different part of the DOM. By default, the portal
  element is appended to `<body>`. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import { useEnclosingInsideMarker } from "../../foundation/dismiss/index.js";
	import type { WebTypes } from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { PopupPortal } from "../../foundation/portal/index.js";
	import { PreviewCardPortalContext, PreviewCardRootContext } from "./preview-card-context.js";
	import type { PreviewCardPortalProps } from "./preview-card-types.js";

	// 1. Props
	let {
		keepMounted = false,
		container,
		id,
		ref = $bindable(null),
		...rest
	}: PreviewCardPortalProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const card = PreviewCardRootContext.get("PreviewCard.Portal");
	const portal = new PopupPortalStore<WebTypes>(() => ({ keepMounted }), { popup: card.popup });
	PreviewCardPortalContext.set(portal);

	// 3. Shared behaviours
	// A press anywhere in the portal is inside the popups the card is rendered in.
	const inside = useEnclosingInsideMarker(card.enclosingTree, PopupNodeContext.getOr(null));
</script>

<!-- A preview card takes no focus: its portal only moves its element. -->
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
