<!--
  @component
  Groups all parts of the preview card. Doesn't render its own HTML element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Payload = unknown">
	import { bound, REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { PreviewCardStore } from "@sohedra/primitives-core/preview-card";

	import {
		createChangeEventDetails,
		fallbackEvent,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { usePopupRoot, usePopupRootDeps } from "../../foundation/popup/index.js";
	import { PreviewCardRootContext } from "./preview-card-context.js";
	import type { PreviewCardRootProps } from "./preview-card-types.js";

	// 1. Props
	let {
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		handle,
		triggerId,
		defaultTriggerId,
		children,
	}: PreviewCardRootProps<Payload> = $props();

	const uid = $props.id();

	// 2. Store and context
	// A card nested in another card joins its popup tree; any other card starts one, and remembers
	// the tree it is rendered in for the presses its Portal passes on.
	const enclosingTree = PopupTreeContext.getOr(null);
	const parentCard = PreviewCardRootContext.getOr(null);
	const card = new PreviewCardStore<Payload, WebTypes>(
		() => ({
			defaultOpen,
			triggerId,
			defaultTriggerId,
			onOpenChange,
			onOpenChangeComplete,
			handle,
		}),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			...usePopupRootDeps(sohedraId(uid), { tree: parentCard ? "join" : "own" }),
			changeEvent: fallbackEvent,
			enclosingTree,
		},
	);
	card.connect();
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	PreviewCardRootContext.set(card as PreviewCardStore<unknown, WebTypes>);

	// 3. Shared behaviours
	usePopupRoot(card.popup);

	// 4. Own wiring
	/** Closes the preview card. */
	export function close(): void {
		card.popup.setOpen(false, createChangeEventDetails(REASONS.imperativeAction, fallbackEvent()));
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		card.popup.unmount();
	}
</script>

{@render children?.({ payload: card.popup.payload })}
