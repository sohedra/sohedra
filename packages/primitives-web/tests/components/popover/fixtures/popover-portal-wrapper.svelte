<!--
  The conformance wrapper of Popover.Positioner: Root > Portal, open for its trigger from the first
  render unless the props say `open: false`, with the Portal kept mounted so a closed Positioner
  stays in the DOM. The demo renders its own Positioner.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Popover } from "#lib/components/popover/index.js";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<Popover.Root open={partProps.open !== false} triggerId="wrapper-trigger">
	<Popover.Trigger id="wrapper-trigger">Trigger</Popover.Trigger>
	<Popover.Portal keepMounted>{@render children()}</Popover.Portal>
</Popover.Root>
