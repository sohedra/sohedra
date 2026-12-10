<!--
  The demo with its `open` held by this parent, whose `onOpenChange` also gets the parent's value
  before the change, which a test can't read from outside the binding.
-->
<script lang="ts">
	import type { TooltipRootChangeEventDetails } from "#lib/components/tooltip/tooltip-types.js";

	import TooltipDemo from "./tooltip-demo.svelte";

	let {
		variant = "contained",
		onOpenChange,
	}: {
		variant?: "contained" | "detached" | "multiple";
		onOpenChange?: (
			open: boolean,
			details: TooltipRootChangeEventDetails,
			currentOpen: boolean,
		) => void;
	} = $props();

	let open = $state(false);
</script>

<TooltipDemo
	{variant}
	bind:open
	rootProps={{ onOpenChange: (next, details) => onOpenChange?.(next, details, open) }}
/>
