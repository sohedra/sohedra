<!--
  @component
  Positions the toast against the anchor. Renders a `<div>` element.
-->
<script lang="ts">
	import { mergeStyles } from "@sohedra/primitives-core/foundation/kernel";
	import { initialPosition } from "@sohedra/primitives-core/foundation/position";
	import { ToastPositionerStore } from "@sohedra/primitives-core/toast";
	import { untrack } from "svelte";

	import {
		attachmentProps,
		attachRef,
		isElement,
		Part,
		useDirection,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { usePositioner, PopupLayoutStore } from "../../foundation/position/index.js";
	import { ToastRootCssVariables, toastPositionerStateMapping } from "./toast-attributes.js";
	import { ToastPositionerContext, ToastProviderContext } from "./toast-context.js";
	import type { ToastPositionerProps } from "./toast-types.js";

	// 1. Props
	let {
		toast,
		anchor,
		positionMethod,
		side,
		align,
		sideOffset,
		alignOffset,
		collisionBoundary,
		collisionPadding,
		arrowPadding,
		sticky,
		disableAnchorTracking,
		collisionAvoidance,
		ref = $bindable(null),
		...rest
	}: ToastPositionerProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Positioner");
	const direction = useDirection();

	// Props not given fall back to the toast's `positionerProps`, then to the defaults.
	const fromToast = $derived(toast.positionerProps ?? {});
	const placement = $derived({
		anchor: anchor === undefined ? fromToast.anchor : anchor,
		positionMethod: positionMethod ?? fromToast.positionMethod ?? "absolute",
		side: side ?? fromToast.side ?? "top",
		align: align ?? fromToast.align ?? "center",
		sideOffset: sideOffset ?? fromToast.sideOffset ?? 0,
		alignOffset: alignOffset ?? fromToast.alignOffset ?? 0,
		collisionBoundary: collisionBoundary ?? fromToast.collisionBoundary ?? "clipping-ancestors",
		collisionPadding: collisionPadding ?? fromToast.collisionPadding ?? 5,
		arrowPadding: arrowPadding ?? fromToast.arrowPadding ?? 5,
		sticky: sticky ?? fromToast.sticky ?? false,
		disableAnchorTracking: disableAnchorTracking ?? fromToast.disableAnchorTracking ?? false,
		collisionAvoidance: collisionAvoidance ??
			fromToast.collisionAvoidance ?? { fallbackAxisSide: "end" as const },
	});
	const rtl = $derived(direction.current === "rtl");

	// What positioning reads of the anchored toast, and the position its Arrow reads.
	const anchored = new ToastPositionerStore<WebTypes>({
		initial: untrack(() => initialPosition({ side: placement.side, align: placement.align, rtl })),
	});
	ToastPositionerContext.set(anchored);

	// 3. Shared behaviours
	// Positions the anchored toast against its anchor, for as long as it lives.
	const layout = new PopupLayoutStore();
	const position = usePositioner(
		anchored.positioner,
		() => ({
			layout,
			anchor: isElement(placement.anchor) ? placement.anchor : undefined,
			positionMethod: placement.positionMethod,
			side: placement.side,
			align: placement.align,
			sideOffset: placement.sideOffset,
			alignOffset: placement.alignOffset,
			collisionBoundary: placement.collisionBoundary,
			collisionPadding: placement.collisionPadding,
			arrowPadding: placement.arrowPadding,
			sticky: placement.sticky,
			disableAnchorTracking: placement.disableAnchorTracking,
			collisionAvoidance: placement.collisionAvoidance,
			keepMounted: true,
			rtl,
		}),
		{ popup: anchored },
	);

	// 4. Own wiring
	const style = $derived(
		mergeStyles(
			position.style,
			`${ToastRootCssVariables.index}: ${provider.toastStackIndex(toast.id)}`,
		),
	);
	const attachments = attachmentProps(
		attachRef<HTMLElement>(
			anchored.setPositionerElement,
			() => anchored.positionerElement as HTMLElement | null,
		),
	);
</script>

<Part
	tag="div"
	bind:ref
	state={anchored.state}
	attrs={toastPositionerStateMapping}
	role="presentation"
	{style}
	{...attachments}
	{...position.props}
	user={rest}
/>
