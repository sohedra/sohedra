<!--
  @component
  Groups all parts of the tooltip. Doesn't render its own element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Payload = unknown">
	import {
		bound,
		createChangeEventDetails,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { TooltipStore } from "@sohedra/primitives-core/tooltip";

	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { usePopupRootDeps, usePopupRoot } from "../../foundation/popup/index.js";
	import { useCursorTracking } from "../../foundation/position/index.js";
	import { TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipRootProps } from "./tooltip-types.js";

	// 1. Props
	let {
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		disabled,
		disableHoverablePopup,
		trackCursorAxis,
		handle,
		triggerId,
		defaultTriggerId,
		children,
	}: TooltipRootProps<Payload> = $props();

	const uid = $props.id();

	// 2. Store and context
	const deps = usePopupRootDeps(sohedraId(uid), { tree: "none" });
	// A tooltip isn't a node of a popup tree: popups nested in it join the enclosing one.
	const tooltip = new TooltipStore<Payload, OpenTUITypes>(
		() => ({
			defaultOpen,
			triggerId,
			defaultTriggerId,
			onOpenChange,
			onOpenChangeComplete,
			disabled,
			disableHoverablePopup,
			trackCursorAxis,
			handle,
		}),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			...deps,
		},
	);
	tooltip.connect();
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	TooltipRootContext.set(tooltip as TooltipStore<unknown, OpenTUITypes>);

	// 3. Shared behaviours
	usePopupRoot(tooltip.popup);
	// The mouse over the app, for a tooltip that follows the cursor; each trigger wires its side.
	useCursorTracking(tooltip.popup, tooltip.cursor);

	// 4. Own wiring
	/** Closes the tooltip. */
	export function close(): void {
		tooltip.popup.setOpen(
			false,
			createChangeEventDetails(REASONS.imperativeAction, deps.platform.events.none()),
		);
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		tooltip.popup.unmount();
	}
</script>

{@render children?.({ payload: tooltip.popup.payload })}
