<!--
  @component
  Groups all parts of the popover. Doesn't render its own element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Payload = unknown">
	import {
		bound,
		createChangeEventDetails,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";
	import { PopoverStore } from "@sohedra/primitives-core/popover";

	import { useDismissRoot } from "../../foundation/dismiss/index.js";
	import { usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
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
	const platform = usePlatform();
	const tree = PopupTreeContext.current() ?? new PopupTree<OpenTUITypes>();
	PopupTreeContext.set(tree);
	const popover = new PopoverStore<Payload, OpenTUITypes>(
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
			platform,
		},
	);
	popover.connect();
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	PopoverRootContext.set(popover as PopoverStore<unknown, OpenTUITypes>);
	const popup = popover.popup;

	// 3. Shared behaviours
	useDismissRoot(popup);

	// 4. Own wiring
	// A terminal has no animations: a frame after `open` changes, the opening completes or the
	// popup unmounts.
	$effect(() => {
		if (!popup.mounted) return;
		const open = popup.open;
		return platform.scheduler.frame(() => (open ? popup.completeOpen() : popup.unmount()));
	});

	/** Closes the popover. */
	export function close(): void {
		popover.close(createChangeEventDetails(REASONS.imperativeAction, platform.events.none()));
	}

	/** Ends the closing phase of the popover. */
	export function unmount(): void {
		popup.unmount();
	}
</script>

{@render children?.({ payload: popup.payload })}
