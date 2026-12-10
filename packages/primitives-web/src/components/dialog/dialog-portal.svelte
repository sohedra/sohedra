<!--
  @component
  A portal element that moves the popup to a different part of the DOM. By default, the portal
  element is appended to `<body>`. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

	import { useAncestorsInsideMarker } from "../../foundation/dismiss/index.js";
	import { attachRef, type WebTypes } from "../../foundation/kernel/index.js";
	import { INERT_MARKER } from "../../foundation/popup-base/index.js";
	import { PopupPortal } from "../../foundation/portal/index.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import type { DialogPortalProps } from "./dialog-types.js";

	// 1. Props
	let {
		keepMounted = false,
		container,
		id,
		ref = $bindable(null),
		...rest
	}: DialogPortalProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Portal");
	const portal = new PopupPortalStore<WebTypes>(() => ({ keepMounted }), { popup: dialog.popup });
	DialogPortalContext.set(portal);

	// 3. Shared behaviours
	// A press anywhere in the portal is inside the popups this one is nested in.
	const inside = useAncestorsInsideMarker(dialog.popup);

	// 4. Own wiring
	// The internal backdrop's element: an outside press on it dismisses the dialog.
	const attachInternalBackdrop = attachRef<HTMLElement>((element) =>
		dialog.setInternalBackdropElement(element),
	);
	const internalBackdrop = { [INERT_MARKER]: "" };
</script>

<!-- The internal backdrop of a modal dialog blocks pointer input to the page. -->
{#snippet before()}
	{#if dialog.internalBackdropMounted}
		<div
			role="presentation"
			{...internalBackdrop}
			inert={!dialog.popup.open}
			style="position: fixed; inset: 0; user-select: none; -webkit-user-select: none"
			{@attach attachInternalBackdrop}
		></div>
	{/if}
{/snippet}

<PopupPortal
	bind:ref
	state={portal.state}
	mounted={portal.mounted}
	{container}
	id={partId(id, sohedraId(uid))}
	inside={inside.props}
	{before}
	user={rest}
/>
