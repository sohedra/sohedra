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
	import { PopoverStore } from "@sohedra/primitives-core/popover";

	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { usePopupRoot, usePopupRootDeps } from "../../foundation/popup/index.js";
	import { PopoverRootContext } from "./popover-context.js";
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
	const deps = usePopupRootDeps(sohedraId(uid));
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
			...deps,
			open: bound(
				() => open,
				(next) => (open = next),
			),
		},
	);
	popover.connect();
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	PopoverRootContext.set(popover as PopoverStore<unknown, OpenTUITypes>);
	const popup = popover.popup;

	// 3. Shared behaviours
	// As on the web, only the main button presses, unless the popover closes as the press goes down.
	usePopupRoot(popup, {
		dismissible: ({ button }) => button === 0 || popover.outsidePressEvent.mouse === "sloppy",
	});

	/** Closes the popover. */
	export function close(): void {
		popover.close(createChangeEventDetails(REASONS.imperativeAction, deps.platform.events.none()));
	}

	/** Ends the closing phase of the popover. */
	export function unmount(): void {
		popup.unmount();
	}
</script>

{@render children?.({ payload: popup.payload })}
