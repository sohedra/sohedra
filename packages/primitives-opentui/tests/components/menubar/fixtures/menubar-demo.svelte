<!-- A menubar of three menus, one with a submenu and one that may be disabled, and what happened. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu, Menubar, type MenubarProps } from "../../../../src/index.js";

	let {
		log = [],
		isEditDisabled = false,
		openOnHover = false,
		keepMounted = false,
		filters = false,
		hasView = true,
		...bar
	}: {
		log?: string[];
		isEditDisabled?: boolean;
		openOnHover?: boolean;
		keepMounted?: boolean;
		/** Whether the menu "edit" and the submenu "recent" are filterable; that is in "edit" too then. */
		filters?: boolean;
		/** Whether the menu "view" is there. */
		hasView?: boolean;
	} & MenubarProps = $props();

	const heard =
		(name: string) =>
		(open: boolean, { reason }: { reason: string }) =>
			void log.push(`${name}:${open}:${reason}`);
</script>

{#snippet menu(name: string, items: Snippet, disabled = false)}
	<Menu.Root onOpenChange={heard(name)}>
		<Menu.Trigger id={name} {disabled} {openOnHover} paddingRight={1}
			><text>{name}</text></Menu.Trigger
		>
		{@render popup(`${name}-popup`, items)}
	</Menu.Root>
{/snippet}
{#snippet popup(id: string, items: Snippet)}
	<Menu.Portal {keepMounted}>
		<Menu.Positioner>
			<Menu.Popup {id}>
				{#snippet children({ state })}
					<box id={`${id} ${state.instant}`}></box>
					{@render items()}
				{/snippet}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}
{#snippet item(id: string)}
	<Menu.Item {id} onPress={() => void log.push(id)}><text>{id}</text></Menu.Item>
{/snippet}
{#snippet submenu()}
	<Menu.SubmenuRoot onOpenChange={heard("recent")}>
		<Menu.SubmenuTrigger id="recent"><text>recent</text></Menu.SubmenuTrigger>
		{@render popup("recent-popup", recent)}
	</Menu.SubmenuRoot>
{/snippet}

{#snippet file()}
	{@render item("new")}
	{#if filters}
		<Menu.FilterProvider>{@render submenu()}</Menu.FilterProvider>
	{:else}
		{@render submenu()}
	{/if}
{/snippet}
{#snippet recent()}
	{#if filters}<Menu.Input id="recent-input" width={8} />{/if}
	{@render item("notes")}
{/snippet}
{#snippet edit()}
	{#if filters}<Menu.Input id="edit-input" width={8} />{/if}
	{@render item("undo")}
	{#if filters}<Menu.FilterProvider>{@render submenu()}</Menu.FilterProvider>{/if}
{/snippet}
{#snippet view()}{@render item("zoom")}{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<box id="above" height={0}></box>
	<Menubar id="bar" {...bar}>
		{@render menu("file", file)}
		{#if filters}
			<Menu.FilterProvider>{@render menu("edit", edit)}</Menu.FilterProvider>
		{:else}
			{@render menu("edit", edit, isEditDisabled)}
		{/if}
		{#if hasView}{@render menu("view", view)}{/if}
	</Menubar>
	<box id="page" onMouseDown={() => void log.push("page")}><text>The page below</text></box>
</box>
