<!-- A menubar of three menus, one with a submenu and one that may be disabled, and what happened. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu, Menubar, type MenubarProps } from "../../../../src/index.js";

	let {
		log = [],
		isEditDisabled = false,
		openOnHover = false,
		...bar
	}: { log?: string[]; isEditDisabled?: boolean; openOnHover?: boolean } & MenubarProps = $props();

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
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup {id}>{@render items()}</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}
{#snippet item(id: string)}
	<Menu.Item {id} onPress={() => void log.push(id)}><text>{id}</text></Menu.Item>
{/snippet}

{#snippet file()}
	{@render item("new")}
	<Menu.SubmenuRoot onOpenChange={heard("recent")}>
		<Menu.SubmenuTrigger id="recent"><text>recent</text></Menu.SubmenuTrigger>
		{@render popup("recent-popup", recent)}
	</Menu.SubmenuRoot>
{/snippet}
{#snippet recent()}{@render item("notes")}{/snippet}
{#snippet edit()}{@render item("undo")}{/snippet}
{#snippet view()}{@render item("zoom")}{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<box id="above" height={0} />
	<Menubar id="bar" {...bar}>
		{@render menu("file", file)}
		{@render menu("edit", edit, isEditDisabled)}
		{@render menu("view", view)}
	</Menubar>
	<box id="page" onMouseDown={() => void log.push("page")}><text>The page below</text></box>
</box>
