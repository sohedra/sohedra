<!--
  @component
  A viewport that shows the active trigger's content, created anew for each trigger and payload.
  Renders a `<view>` element. No transitions yet: the change is shown at once.
-->
<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { ViewportContent } from "@sohedra/primitives-core/foundation/position";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { layout, type LynxTypes } from "../../foundation/kernel/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverViewportProps } from "./popover-types.js";

	// 1. Props
	let { children, ...rest }: PopoverViewportProps = $props();

	// 2. Store and context
	const popup = PopoverRootContext.get("Popover.Viewport").popup;
	const content = new ViewportContent<LynxTypes>({ popup, measureTriggerOffset });
	content.connect();

	// 4. Own wiring
	/** How far the centre of `to` lies from the centre of `from`, from the boxes Lynx reported. */
	function measureTriggerOffset(from: LynxElement, to: LynxElement) {
		const a = layout.get(from);
		const b = layout.get(to);
		if (!a || !b) return { horizontal: 0, vertical: 0 };
		return {
			horizontal: b.x + b.width / 2 - (a.x + a.width / 2),
			vertical: b.y + b.height / 2 - (a.y + a.height / 2),
		};
	}

	// Core hears that the content for the current trigger is shown, after each update that changes it.
	// With no transitions, the previous content is gone at once, but its direction stays.
	watch(
		[
			() => popup.open,
			() => popup.mounted,
			() => popup.activeTriggerElement,
			() => content.contentKey,
		],
		() => {
			const offset = content.incomingOffset;
			if (offset) {
				content.showPrevious(offset);
				content.clearPrevious();
			}
			content.settle();
		},
	);
</script>

<view {...rest}
	>{#key content.contentKey}{@render children?.({ state: content.state })}{/key}</view
>
