<!-- The MenuFilterRoot.test.tsx trees of a filterable menu ("Actions", its input "Filter actions") with submenus in its list: plain items `before` and `after` the submenus, each submenu… -->
<script lang="ts" module>
	import type {
		MenuFilterProviderProps,
		MenuSubmenuRootProps,
		MenuSubmenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	export interface SubmenuConfig {
		label: string;
		inputLabel?: string;
		items?: string[];
		filterable?: boolean;
		input?: boolean;
		providerProps?: Partial<MenuFilterProviderProps>;
		triggerProps?: Partial<MenuSubmenuTriggerProps>;
		rootProps?: Partial<MenuSubmenuRootProps>;
		bindOpen?: boolean;
		nested?: { label: string; items: string[] };
	}
</script>

<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		rootProps = {},
		before = [],
		after = [],
		submenus = [],
		group = false,
		direction,
		withOutside = false,
		submenuOpen = $bindable(),
	}: {
		rootProps?: Partial<MenuRootProps>;
		before?: string[];
		after?: string[];
		submenus?: SubmenuConfig[];
		group?: boolean;
		direction?: "ltr" | "rtl";
		withOutside?: boolean;
		submenuOpen?: boolean;
	} = $props();
</script>

{#snippet submenuContent(config: SubmenuConfig)}
	<Menu.SubmenuTrigger {...config.triggerProps}>{config.label}</Menu.SubmenuTrigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if config.filterable !== false && config.input !== false}
					<Menu.Input aria-label={config.inputLabel} />
					<Menu.List>
						{#each config.items ?? [] as item (item)}
							<Menu.Item>{item}</Menu.Item>
						{/each}
						{#if config.nested}
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger>{config.nested.label}</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											{#each config.nested.items as item (item)}
												<Menu.Item>{item}</Menu.Item>
											{/each}
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
						{/if}
					</Menu.List>
				{:else}
					{#each config.items ?? [] as item (item)}
						<Menu.Item>{item}</Menu.Item>
					{/each}
				{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}
{#snippet submenuRoot(config: SubmenuConfig)}
	{#if config.bindOpen}
		<Menu.SubmenuRoot bind:open={submenuOpen} {...config.rootProps}>
			{@render submenuContent(config)}
		</Menu.SubmenuRoot>
	{:else}
		<Menu.SubmenuRoot {...config.rootProps}>
			{@render submenuContent(config)}
		</Menu.SubmenuRoot>
	{/if}
{/snippet}
{#snippet submenuList()}
	{#each submenus as config (config.label)}
		{#if config.filterable === false}
			{@render submenuRoot(config)}
		{:else}
			<Menu.FilterProvider {...config.providerProps}>
				{@render submenuRoot(config)}
			</Menu.FilterProvider>
		{/if}
	{/each}
{/snippet}

<DirectionProvider {direction}>
	<Menu.FilterProvider>
		<Menu.Root defaultOpen {...rootProps}>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							{#each before as item (item)}
								<Menu.Item>{item}</Menu.Item>
							{/each}
							{#if group}
								<Menu.Group>
									{@render submenuList()}
								</Menu.Group>
							{:else}
								{@render submenuList()}
							{/if}
							{#each after as item (item)}
								<Menu.Item>{item}</Menu.Item>
							{/each}
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
	{#if withOutside}
		<button type="button">Outside</button>
	{/if}
</DirectionProvider>
