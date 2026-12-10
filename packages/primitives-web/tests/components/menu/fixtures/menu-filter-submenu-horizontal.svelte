<!-- The horizontal menus of MenuFilterSubmenuRoot.test.tsx ("closing a filtered submenu from the keyboard"): a horizontal menu (filterable with `parentFilterable`) whose list holds `before`… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		parentFilterable = false,
		submenuFilterable = false,
		before = ["First"],
		after = ["Last"],
		container,
	}: {
		parentFilterable?: boolean;
		submenuFilterable?: boolean;
		before?: string[];
		after?: string[];
		container?: ShadowRoot;
	} = $props();
</script>

{#snippet submenu()}
	<Menu.SubmenuRoot>
		<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
		<Menu.Portal {container}>
			<Menu.Positioner>
				<Menu.Popup data-testid="submenu">
					{#if submenuFilterable}<Menu.Input aria-label="Filter child actions" />{/if}
					<Menu.List>
						<Menu.Item>Child</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.SubmenuRoot>
{/snippet}

{#snippet menu()}
	<Menu.Root orientation="horizontal">
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					{#if parentFilterable}<Menu.Input aria-label="Filter actions" />{/if}
					<Menu.List>
						{#each before as item (item)}<Menu.Item>{item}</Menu.Item>{/each}
						{#if submenuFilterable}
							<Menu.FilterProvider>{@render submenu()}</Menu.FilterProvider>
						{:else}
							{@render submenu()}
						{/if}
						{#each after as item (item)}<Menu.Item>{item}</Menu.Item>{/each}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if parentFilterable}
	<Menu.FilterProvider>{@render menu()}</Menu.FilterProvider>
{:else}
	{@render menu()}
{/if}
