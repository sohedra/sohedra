<!--
  @component
  Groups all parts of the popover. Doesn't render its own element.
-->
<script lang="ts">
	import { root } from "@sohedra/lynx";
	import type { LynxTouchEvent } from "@sohedra/lynx/elements";
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";
	import {
		PopoverStore,
		type PopoverRootChangeEventDetails,
	} from "@sohedra/primitives-core/popover";
	import type { Snippet } from "svelte";
	import { on } from "svelte/events";

	import { lynxPlatform, sameTap, type LynxTypes } from "../../foundation/kernel/index.js";
	import { PopoverRootContext, PopupNodeContext, PopupTreeContext } from "./popover-context.js";

	// 1. Props
	let {
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		children,
	}: {
		open?: boolean | undefined;
		defaultOpen?: boolean | undefined;
		onOpenChange?:
			| ((open: boolean, details: PopoverRootChangeEventDetails<LynxTypes>) => void)
			| undefined;
		onOpenChangeComplete?: ((open: boolean) => void) | undefined;
		children: Snippet;
	} = $props();

	// 2. Store and context
	const popupId = $props.id();
	const parentNode = PopupNodeContext.current();
	const tree = PopupTreeContext.current() ?? new PopupTree<LynxTypes>();
	PopupTreeContext.set(tree);
	const popover = new PopoverStore<unknown, LynxTypes>(
		() => ({
			defaultOpen,
			triggerId: undefined,
			defaultTriggerId: undefined,
			onOpenChange,
			onOpenChangeComplete,
			modal: false,
			handle: undefined,
		}),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			defaultPopupId: popupId,
			tree,
			nested: parentNode !== undefined,
			platform: lynxPlatform,
		},
	);
	popover.connect();
	PopoverRootContext.set(popover);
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
</script>

{@render children()}
