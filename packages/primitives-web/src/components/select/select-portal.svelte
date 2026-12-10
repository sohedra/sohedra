<!--
  @component
  A portal element that moves the popup to a different part of the DOM. By default, the portal
  element is appended to `<body>`. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { SelectPortalState } from "./select-types.js";

	const STATE: SelectPortalState = {};
</script>

<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { useAncestorsInsideMarker } from "../../foundation/dismiss/index.js";
	import { PopupPortal } from "../../foundation/portal/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectPortalProps } from "./select-types.js";

	// 1. Props
	let { container, id, ref = $bindable(null), ...rest }: SelectPortalProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Portal");

	// 3. Shared behaviours
	// A press anywhere in the portal is inside the popups this one is nested in.
	const inside = useAncestorsInsideMarker(select.popup);
</script>

<!-- It renders while the popup is mounted, or force-mounted (hidden) so closed typeahead and
autofill find the items. -->
<PopupPortal
	bind:ref
	state={STATE}
	mounted={select.portalMounted}
	{container}
	id={partId(id, sohedraId(uid))}
	inside={inside.props}
	user={rest}
/>
