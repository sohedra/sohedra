<!--
  @component
  A custom element to display instead of the native cursor while using the scrub area. Renders a
  `<span>` element in the document's body.

  This component uses the [Pointer Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API),
  which may prompt the browser to display a related notification. It is disabled in Safari to
  avoid a layout shift that this notification causes there.
-->
<script module lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { ownerDocument } from "../../foundation/kernel/index.js";

	const CURSOR_STYLE = "position: fixed; top: 0px; left: 0px; pointer-events: none";

	/**
	 * The cursor lives in its document's body. The element is the only node of its block, so
	 * Svelte's removal of the block removes it wherever it is; the teardown removes it otherwise.
	 */
	const attachToBody: Attachment<HTMLElement> = (element) => {
		ownerDocument(element).body.appendChild(element);
		return () => element.remove();
	};
</script>

<script lang="ts">
	import { Part, userAgent } from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext, NumberFieldScrubAreaContext } from "./number-field-context.js";
	import type { NumberFieldScrubAreaCursorProps } from "./number-field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: NumberFieldScrubAreaCursorProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.ScrubAreaCursor");
	const scrub = NumberFieldScrubAreaContext.get("NumberField.ScrubAreaCursor");

	// 4. Own wiring
	// The cursor shows while its area scrubs with a locked pointer (not on touch, not in WebKit,
	// which doesn't lock).
	const shown = $derived(
		scrub.scrubbing && !userAgent.engine.webkit && !scrub.touchInput && !scrub.pointerLockDenied,
	);
</script>

{#if shown}
	<Part
		tag="span"
		bind:ref
		state={numberField.state}
		attrs={numberFieldStateMapping}
		role="presentation"
		style={CURSOR_STYLE}
		{@attach attachToBody}
		{@attach scrub.attachCursor}
		user={rest}
	/>
{/if}
