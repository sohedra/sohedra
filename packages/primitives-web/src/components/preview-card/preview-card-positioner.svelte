<!--
  @component
  Positions the preview card against the trigger. Renders a `<div>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { POPUP_BEHAVIOR } from "@sohedra/primitives-core/foundation/popup";

	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import {
		PreviewCardPortalContext,
		PreviewCardPositionerContext,
		PreviewCardRootContext,
	} from "./preview-card-context.js";
	import { createInlineMiddleware } from "./preview-card-inline-rect.js";
	import type { PreviewCardPositionerProps } from "./preview-card-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PreviewCardPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const card = PreviewCardRootContext.get("PreviewCard.Positioner");
	const portal = PreviewCardPortalContext.get("PreviewCard.Positioner");

	// 3. Shared behaviours
	// A step that places the card against one line of a wrapped link.
	const inline = createInlineMiddleware(card);
</script>

<AnchoredPositioner
	bind:ref
	popup={card.popup}
	nodeId={sohedraId(uid)}
	context={PreviewCardPositionerContext}
	state={(positioner) => card.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	attrs={popupStateMapping}
	defaultSide={POPUP_BEHAVIOR.previewCard.side}
	{inline}
	user={rest}
/>
