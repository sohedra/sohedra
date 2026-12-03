<!--
  @component
  A container for the contents of a toast. Renders a `<div>` element.
-->
<script lang="ts">
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext, ToastRootMeasureContext } from "./toast-context.js";
	import type { ToastContentProps } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToastContentProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Content");
	const measure = ToastRootMeasureContext.get("Toast.Content");

	// 4. Own wiring
	/** The toast is measured again whenever its content changes size. */
	const attachContent: Attachment<HTMLElement> = (node) => {
		untrack(() => measure.remeasure());
		if (typeof ResizeObserver !== "function" || typeof MutationObserver !== "function") {
			return;
		}
		const remeasure = () => measure.remeasure({ flush: true });
		const resizeObserver = new ResizeObserver(remeasure);
		const mutationObserver = new MutationObserver(remeasure);
		resizeObserver.observe(node);
		mutationObserver.observe(node, { childList: true, subtree: true, characterData: true });
		return () => {
			resizeObserver.disconnect();
			mutationObserver.disconnect();
		};
	};
	const attachments = attachmentProps(attachContent);
</script>

<Part tag="div" bind:ref state={root.contentState} {...attachments} user={rest} />
