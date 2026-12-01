<!--
	Places a Tabs part for the conformance suite: a Tabs.Panel in a Tabs.Root (`panel`, hidden while
	its props say so), a Tabs.Tab (value "1") in a Tabs.List whose root selects it while its props
	say so, or a Tabs.List or Tabs.Indicator in a Tabs.Root (and Tabs.List).
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Tabs } from "#lib/components/tabs/index.js";

	let {
		children,
		partProps,
		part,
	}: {
		children: Snippet;
		partProps: Record<string, unknown>;
		part: "list" | "tab" | "panel" | "indicator";
	} = $props();
</script>

{#if part === "list"}
	<Tabs.Root>{@render children()}</Tabs.Root>
{:else if part === "panel"}
	<Tabs.Root value={partProps.hiddenPanel === true ? 1 : 0}>{@render children()}</Tabs.Root>
{:else if part === "tab"}
	<Tabs.Root value={partProps.active === true ? "1" : "0"}>
		<Tabs.List>{@render children()}</Tabs.List>
	</Tabs.Root>
{:else}
	<Tabs.Root defaultValue={1}>
		<Tabs.List>
			<Tabs.Tab value={1}>One</Tabs.Tab>
			{@render children()}
		</Tabs.List>
	</Tabs.Root>
{/if}
