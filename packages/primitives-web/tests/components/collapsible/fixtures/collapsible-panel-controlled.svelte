<!--
	A controlled Collapsible (`bind:open`) with a
	kept-mounted Panel. `trigger: null` renders an empty Trigger; `externalToggle` adds a button that
	toggles the state from outside.
-->
<script lang="ts">
	const PANEL_CONTENT = "This is panel content";
	import { Collapsible } from "#lib/components/collapsible/index.js";

	let {
		trigger = "Trigger",
		externalToggle = false,
	}: { trigger?: string | null; externalToggle?: boolean } = $props();

	let open = $state(false);
</script>

<Collapsible.Root bind:open>
	{#if trigger === null}
		<Collapsible.Trigger />
	{:else}
		<Collapsible.Trigger>{trigger}</Collapsible.Trigger>
	{/if}
	<Collapsible.Panel keepMounted>{PANEL_CONTENT}</Collapsible.Panel>
</Collapsible.Root>

{#if externalToggle}
	<button type="button" onclick={() => (open = !open)}>toggle externally</button>
{/if}
