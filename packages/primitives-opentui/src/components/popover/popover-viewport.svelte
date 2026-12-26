<!--
  @component
  A viewport that shows the active trigger's content, created anew for each trigger and payload.
  Renders a `<box>` element. A terminal has no transitions: the change is shown at once.
-->
<script lang="ts">
	import type { Renderable } from "@opentui/core";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { ViewportContent } from "@sohedra/primitives-core/foundation/position";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverViewportProps, PopoverViewportState } from "./popover-types.js";

	// 1. Props
	let { children, ref = $bindable(null), ...rest }: PopoverViewportProps = $props();

	// 2. Store and context
	const popup = PopoverRootContext.get("Popover.Viewport").popup;
	const content = new ViewportContent<OpenTUITypes>({ popup, measureTriggerOffset });
	content.connect();

	// 4. Own wiring
	/** How far the centre of `to` lies from the centre of `from`, in cells. */
	function measureTriggerOffset(from: OpenTUIElement, to: OpenTUIElement) {
		// Boundary: triggers are boxes, laid out by the time the popup moves between them.
		const a = from.renderable as Renderable;
		const b = to.renderable as Renderable;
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

{#snippet body({ state }: { state: PopoverViewportState })}
	{#key content.contentKey}{@render children?.({ state })}{/key}
{/snippet}

<Part bind:ref state={content.state} user={rest} {body} />
