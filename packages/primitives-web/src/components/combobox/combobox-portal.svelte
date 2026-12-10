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
	import { ComboboxPortalContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxPortalProps } from "./combobox-types.js";

	// 1. Props
	let {
		keepMounted = false,
		container,
		id,
		ref = $bindable(null),
		...rest
	}: ComboboxPortalProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Portal");
	// It renders while the popup is mounted, kept mounted, or force-mounted (hidden) so closed
	// typeahead and autofill find the items.
	const portal = new PopupPortalStore<WebTypes>(() => ({ keepMounted }), {
		popup: {
			get mounted() {
				return combobox.portalMounted;
			},
		},
	});
	ComboboxPortalContext.set(portal);

	// 3. Shared behaviours
	// A press anywhere in the portal is inside the popups this one is nested in.
	const inside = useAncestorsInsideMarker(combobox.popup);
</script>

<PopupPortal
	bind:ref
	state={portal.state}
	mounted={portal.mounted}
	{container}
	id={partId(id, sohedraId(uid))}
	inside={inside.props}
	user={rest}
/>
