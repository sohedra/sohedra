<!--
  @component
  Groups all parts of the popover. Doesn't render its own element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Payload = unknown">
	import { root } from "@sohedra/lynx";
	import type { LynxTouchEvent } from "@sohedra/lynx/elements";
	import {
		bound,
		createChangeEventDetails,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";
	import { PopoverStore } from "@sohedra/primitives-core/popover";
	import { on } from "svelte/events";

	import { lynxPlatform, sameTap, type LynxTypes } from "../../foundation/kernel/index.js";
	import { PopoverRootContext, PopupNodeContext, PopupTreeContext } from "./popover-context.js";
	import type { PopoverRootProps } from "./popover-types.js";

	// 1. Props
	let {
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		modal,
		handle,
		triggerId,
		defaultTriggerId,
		children,
	}: PopoverRootProps<Payload> = $props();

	const uid = $props.id();

	// 2. Store and context
	const tree = PopupTreeContext.current() ?? new PopupTree<LynxTypes>();
	PopupTreeContext.set(tree);
	const popover = new PopoverStore<Payload, LynxTypes>(
		() => ({
			defaultOpen,
			triggerId,
			defaultTriggerId,
			onOpenChange,
			onOpenChangeComplete,
			modal,
			handle,
		}),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			defaultPopupId: sohedraId(uid),
			tree,
			nested: PopupNodeContext.current() !== undefined,
			platform: lynxPlatform,
		},
	);
	popover.connect();
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	PopoverRootContext.set(popover as PopoverStore<unknown, LynxTypes>);
	const popup = popover.popup;

	// 4. Own wiring
	// While open, every tap on the page reaches its dismissal at the page's root: claimed on the way
	// down, so a nested popover claims it first, and decided on the way up as one whole press.
	$effect(() => {
		if (!popup.open) return;
		const offClaim = on(
			root,
			"tap",
			(event: LynxTouchEvent) => popup.dismiss.claimPress(sameTap(event), event.target),
			{ capture: true },
		);
		const offPress = on(root, "tap", (event: LynxTouchEvent) =>
			popup.dismiss.wholePress(
				{
					event: sameTap(event),
					eventType: "click",
					target: event.target,
					pressBacked: true,
					ignored: false,
				},
				"touch",
			),
		);
		return () => {
			offClaim();
			offPress();
		};
	});

	// No transitions yet: a frame after `open` changes, the opening completes or the popup unmounts.
	$effect(() => {
		if (!popup.mounted) return;
		const open = popup.open;
		return lynxPlatform.scheduler.frame(() => (open ? popup.completeOpen() : popup.unmount()));
	});

	/** Closes the popover. */
	export function close(): void {
		popover.close(createChangeEventDetails(REASONS.imperativeAction, lynxPlatform.events.none()));
	}

	/** Ends the closing phase of the popover. */
	export function unmount(): void {
		popup.unmount();
	}
</script>

{@render children?.({ payload: popup.payload })}
