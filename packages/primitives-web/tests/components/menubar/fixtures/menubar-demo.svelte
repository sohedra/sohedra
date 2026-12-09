<!--
  The canonical Menubar: three menus (File with a Share submenu, Edit, View with a Layout radio
  submenu), its props spread on the root. `variant` puts the triggers inside their menus
  ("contained"), outside on one handle ("detached"), or all inside one Root ("multiple").
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import { Menubar, type MenubarProps } from "#lib/components/menubar/index.js";

	import MenuContent, { type MenuDefinition, menuContents } from "./menubar-menu-content.svelte";

	let {
		variant = "contained",
		...menubarProps
	}: MenubarProps & { variant?: "contained" | "detached" | "multiple" } = $props();

	// As wide as its triggers: an open menu's backdrop covers all but the menubar's own box.
	const style = "display: flex; width: max-content";
	const handle = Menu.createHandle<MenuDefinition>();
	const entries = Object.entries(menuContents);
</script>

{#snippet portal(menu: MenuDefinition | undefined)}
	<Menu.Portal>
		<Menu.Positioner data-testid={menu?.menuTestId}>
			<Menu.Popup>
				<MenuContent items={menu?.items ?? []} />
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

{#if variant === "contained"}
	<Menubar {...menubarProps} {style}>
		{#each entries as [key, menu] (key)}
			<Menu.Root>
				<Menu.Trigger data-testid={menu.triggerTestId}>{menu.label}</Menu.Trigger>
				{@render portal(menu)}
			</Menu.Root>
		{/each}
	</Menubar>
{:else if variant === "detached"}
	<Menubar {...menubarProps} {style}>
		{#each entries as [key, menu] (key)}
			<Menu.Trigger {handle} payload={menu} data-testid={menu.triggerTestId}
				>{menu.label}</Menu.Trigger
			>
		{/each}
	</Menubar>
	<Menu.Root {handle}>
		{#snippet children({ payload })}
			{@render portal(payload)}
		{/snippet}
	</Menu.Root>
{:else}
	<Menubar {...menubarProps} {style}>
		<Menu.Root>
			{#snippet children({ payload })}
				{#each entries as [key, menu] (key)}
					<Menu.Trigger payload={menu} data-testid={menu.triggerTestId}>{menu.label}</Menu.Trigger>
				{/each}
				{@render portal(payload as MenuDefinition | undefined)}
			{/snippet}
		</Menu.Root>
	</Menubar>
{/if}
