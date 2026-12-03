<!--
  Places a part as conformance tests render it, by `level`: root, list, item, portal or positioner.
  Open on the item `conformance` unless `open: false`; the Portal is kept mounted.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let {
		children,
		partProps,
		level,
	}: {
		children: Snippet;
		partProps: Record<string, unknown>;
		level: "root" | "list" | "item" | "portal" | "positioner";
	} = $props();

	const value = $derived(partProps.open === false ? null : "conformance");
</script>

<NavigationMenu.Root {value}>
	{#if level === "root"}
		{@render children()}
	{:else if level === "list" || level === "item"}
		<NavigationMenu.List>
			{#if level === "list"}
				{@render children()}
			{:else}
				<NavigationMenu.Item value="conformance">{@render children()}</NavigationMenu.Item>
			{/if}
		</NavigationMenu.List>
	{:else}
		<NavigationMenu.Portal keepMounted>
			{#if level === "portal"}
				{@render children()}
			{:else}
				<NavigationMenu.Positioner>{@render children()}</NavigationMenu.Positioner>
			{/if}
		</NavigationMenu.Portal>
	{/if}
</NavigationMenu.Root>
