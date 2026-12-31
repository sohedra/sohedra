<!--
  Places a Menu part at `level` for the conformance suite, in a Root open unless the props say
  `open: false`; every open change is canceled. `filter` adds a FilterProvider and a Menu.Input;
  `fixedValue` holds its query.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";

	let {
		children,
		partProps,
		level = "root",
		closed = false,
		withTrigger = false,
		triggerId,
		filter = false,
		withInput = true,
		defaultValue,
		fixedValue,
	}: {
		children: Snippet;
		partProps: Record<string, unknown>;
		level?: "root" | "portal" | "positioner" | "popup" | "list" | "radio" | "submenu";
		closed?: boolean;
		withTrigger?: boolean;
		triggerId?: string;
		filter?: boolean;
		withInput?: boolean;
		defaultValue?: string;
		fixedValue?: string;
	} = $props();

	const submenu = $derived(level === "submenu");
	const open = $derived(!closed && (submenu || partProps.open !== false));

	function onOpenChange(_open: boolean, details: MenuRootChangeEventDetails) {
		details.cancel();
	}
</script>

{#snippet input()}
	{#if filter && withInput}<Menu.Input aria-label="Filter" />{/if}
{/snippet}

{#snippet list()}
	<Menu.List>
		{#if level === "list"}
			{@render children()}
		{:else if level === "radio"}
			<Menu.RadioGroup value={partProps.checked === false ? "1" : "0"}>
				{@render children()}
			</Menu.RadioGroup>
		{:else if filter}
			<Menu.FilterProvider>
				<Menu.SubmenuRoot open={partProps.open !== false} {onOpenChange}>
					{@render children()}
				</Menu.SubmenuRoot>
			</Menu.FilterProvider>
		{:else}
			<Menu.SubmenuRoot open={partProps.open !== false} {onOpenChange}>
				{@render children()}
			</Menu.SubmenuRoot>
		{/if}
	</Menu.List>
{/snippet}

{#snippet menu()}
	<Menu.Root {open} disabled={partProps.disabled === true} {triggerId} {onOpenChange}>
		{#if level === "root"}
			{@render children()}
		{:else}
			{#if withTrigger}<Menu.Trigger id={triggerId}>Trigger</Menu.Trigger>{/if}
			<Menu.Portal keepMounted>
				{#if level === "portal"}
					{@render children()}
				{:else}
					<Menu.Positioner>
						{#if level === "positioner"}
							{@render input()}
							{@render children()}
						{:else}
							<Menu.Popup>
								{@render input()}
								{#if level === "popup"}
									{@render children()}
								{:else}
									{@render list()}
								{/if}
							</Menu.Popup>
						{/if}
					</Menu.Positioner>
				{/if}
			</Menu.Portal>
		{/if}
	</Menu.Root>
{/snippet}

{#if filter && fixedValue !== undefined}
	<Menu.FilterProvider bind:value={() => fixedValue, () => {}}>
		{@render menu()}
	</Menu.FilterProvider>
{:else if filter}
	<Menu.FilterProvider {defaultValue}>{@render menu()}</Menu.FilterProvider>
{:else}
	{@render menu()}
{/if}
