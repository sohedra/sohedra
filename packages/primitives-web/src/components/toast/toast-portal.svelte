<!--
  @component
  A portal element that moves the viewport to a different part of the DOM. By default, the portal
  element is appended to `<body>`. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { ToastPortalState } from "./toast-types.js";

	const state: ToastPortalState = {};
	/** A toast's portal marks no press as inside a popup. */
	const inside = {};
</script>

<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { PopupPortal } from "../../foundation/portal/index.js";
	import type { ToastPortalProps } from "./toast-types.js";

	// 1. Props
	let { container, id, ref = $bindable(null), ...rest }: ToastPortalProps = $props();

	const uid = $props.id();
</script>

<!-- The toasts take no focus on their own: the portal only moves its element. -->
<PopupPortal
	bind:ref
	{state}
	mounted
	{container}
	managesFocus={false}
	id={partId(id, sohedraId(uid))}
	{inside}
	user={rest}
/>
