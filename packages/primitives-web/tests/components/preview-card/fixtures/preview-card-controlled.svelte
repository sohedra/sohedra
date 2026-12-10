<!--
  The demo with its `open` held by this parent, whose `onOpenChange` also gets the parent's value
  before the change, which a test can't read from outside the binding. Its trigger is a link.
-->
<script lang="ts">
	import type { PreviewCardRootChangeEventDetails } from "#lib/components/preview-card/preview-card-types.js";

	import PreviewCardDemo from "./preview-card-demo.svelte";

	let {
		variant = "contained",
		onOpenChange,
	}: {
		variant?: "contained" | "detached" | "multiple";
		onOpenChange?: (
			open: boolean,
			details: PreviewCardRootChangeEventDetails,
			currentOpen: boolean,
		) => void;
	} = $props();

	let open = $state(false);
</script>

<PreviewCardDemo
	{variant}
	bind:open
	trigger="Link"
	triggerProps={{ href: "#" }}
	rootProps={{ onOpenChange: (next, details) => onOpenChange?.(next, details, open) }}
/>
