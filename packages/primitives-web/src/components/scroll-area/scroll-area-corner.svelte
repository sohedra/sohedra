<!--
  @component
  A small rectangular area that appears at the intersection of horizontal and vertical
  scrollbars. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { ScrollAreaCornerState } from "./scroll-area-types.js";

	const state: ScrollAreaCornerState = {};
</script>

<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ScrollAreaRootContext } from "./scroll-area-context.js";
	import type { ScrollAreaCornerProps } from "./scroll-area-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ScrollAreaCornerProps = $props();

	// 2. Store and context
	const scrollArea = ScrollAreaRootContext.get("ScrollArea.Corner");

	// 4. Own wiring
	/** Registers the corner, whose presence the geometry pass reads. */
	const attachCorner: Attachment<HTMLElement> = (element) => {
		scrollArea.setElement("corner", element);
		return () => {
			if (scrollArea.element("corner") === element) {
				scrollArea.setElement("corner", null);
			}
		};
	};
	const attachments = attachmentProps(attachCorner);

	// Sized to fill the space between the two scrollbars.
	const style = $derived(
		`position: absolute; bottom: 0; inset-inline-end: 0; width: ${scrollArea.cornerSize.width}px; height: ${scrollArea.cornerSize.height}px`,
	);
</script>

{#if !scrollArea.hidden.corner}
	<Part tag="div" bind:ref {state} aria-hidden={true} {style} {...attachments} user={rest} />
{/if}
