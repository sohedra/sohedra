<!--
  One piece of a tooltip whose triggers hydrate apart from its Root, which the demo can't split:
  `part` is the Root on the handle ("root"), a Root its parent moves to trigger B ("switch"), or a
  detached trigger ("trigger"). The server, which gets no handle, makes its own.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipHandle, TooltipRootProps } from "#lib/components/tooltip/tooltip-types.js";

	let {
		part,
		handle: givenHandle,
		id = "trigger",
		label = "Trigger",
		onOpenChange,
	}: {
		part: "root" | "switch" | "trigger";
		handle?: TooltipHandle;
		id?: string;
		label?: string;
		onOpenChange?: TooltipRootProps["onOpenChange"];
	} = $props();

	// svelte-ignore state_referenced_locally
	const handle = givenHandle ?? Tooltip.createHandle();
	let open = $state(true);
	let activeTriggerId = $state("trigger-a");
</script>

{#if part === "root"}
	<Tooltip.Root {handle} defaultOpen defaultTriggerId="trigger" />
{:else if part === "switch"}
	<button type="button" onclick={() => (activeTriggerId = "trigger-b")}>Switch to B</button>
	<Tooltip.Root
		{handle}
		{open}
		triggerId={activeTriggerId}
		onOpenChange={(nextOpen, eventDetails) => {
			onOpenChange?.(nextOpen, eventDetails);
			open = nextOpen;
		}}
	/>
	{#if activeTriggerId === "trigger-a"}
		<Tooltip.Trigger {handle} id="trigger-a">Trigger A</Tooltip.Trigger>
	{/if}
{:else}
	<Tooltip.Trigger {handle} {id}>{label}</Tooltip.Trigger>
{/if}
