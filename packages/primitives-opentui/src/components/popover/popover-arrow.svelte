<!--
  @component
  Displays an element positioned against the popover anchor, past the popup's edge that faces it.
  Renders a `<box>` element.
-->
<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Part } from "../../foundation/kernel/index.js";
	import { PopoverPositionerContext, PopoverRootContext } from "./popover-context.js";
	import type { PopoverArrowProps } from "./popover-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PopoverArrowProps = $props();

	// 2. Store and context
	// The Arrow belongs in a Popover.Root: outside one this throws first.
	PopoverRootContext.get("Popover.Arrow");
	const positioner = PopoverPositionerContext.get("Popover.Arrow");

	// 4. Own wiring
	// Along the facing edge where core centres it, and wholly past that edge, whatever its size.
	const place = $derived.by(() => {
		const { arrow, physicalSide } = positioner.position;
		const along = arrow?.x == null ? { top: arrow?.y ?? 0 } : { left: arrow.x };
		return { position: "absolute" as const, ...along, [physicalSide]: "100%" as const };
	});

	function attach(node: OpenTUIElement) {
		positioner.setArrowElement(node);
		return () => positioner.setArrowElement(null);
	}
</script>

<Part bind:ref state={positioner.arrowState} {@attach attach} user={rest} after={place} />
