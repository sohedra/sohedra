<!-- A menu of commands in groups with a search field and two submenus, one of which filters too, and what
     happened. -->
<script lang="ts">
	import {
		keepPage,
		Menu,
		type MenuFilterProviderProps,
		type MenuRootProps,
		type MenuSubmenuTriggerProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		provider = {},
		isPlain = false,
		trigger = {},
		...root
	}: {
		log?: string[];
		provider?: MenuFilterProviderProps;
		/** Whether the menu itself has no filter: only one submenu does. */
		isPlain?: boolean;
		/** The props of the submenus' triggers. */
		trigger?: MenuSubmenuTriggerProps;
	} & MenuRootProps = $props();

	const COLORS = ["Amber", "Blue", "Coral"];
	const heard = (name: string) => ({
		onOpenChange: (open: boolean, { reason }: { reason: string }) =>
			void log.push(`${name}:${open}:${reason}`),
	});
</script>

{#snippet item(name: string)}
	<Menu.Item label={name} data-testid={name} ontap={() => void log.push(name)}
		><text>{name}</text></Menu.Item
	>
{/snippet}

{#snippet submenu(id: string, name: string)}
	<Menu.SubmenuTrigger label={name} data-testid={id} {...trigger}
		><text>{name}</text></Menu.SubmenuTrigger
	>
	<Menu.Portal>
		<Menu.Positioner align="start">
			<Menu.Popup data-testid={`${id}-popup`}>
				{#if id === "color"}<Menu.Input data-testid="color-input" />{/if}
				<Menu.List data-testid={`${id}-list`}>
					{#each id === "color" ? COLORS : ["Small", "Large"] as name (name)}{@render item(
							name,
						)}{/each}
				</Menu.List>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

{#snippet menu()}
	<Menu.Root {...heard("menu")} {...root}>
		<Menu.Trigger data-testid="trigger"><text>Edit</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner data-testid="positioner" align="start">
				<Menu.Popup data-testid="popup">
					{#if !isPlain}
						<Menu.Input data-testid="input" />
						<Menu.Clear data-testid="clear"><text>x</text></Menu.Clear>
						<Menu.Empty data-testid="empty"><text>Nothing</text></Menu.Empty>
					{/if}
					<Menu.List data-testid="list">
						<Menu.Group data-testid="Text">
							<Menu.GroupLabel><text>Text</text></Menu.GroupLabel>
							{@render item("Copy")}
							{@render item("Crop")}
							<Menu.CheckboxItem
								label="Wrap"
								data-testid="Wrap"
								onCheckedChange={(on) => void log.push(`Wrap:${on}`)}
								><text>Wrap</text></Menu.CheckboxItem
							>
						</Menu.Group>
						<Menu.SubmenuRoot {...heard("size")}>{@render submenu("size", "Size")}</Menu.SubmenuRoot
						>
						<Menu.FilterProvider>
							<Menu.SubmenuRoot {...heard("color")}
								>{@render submenu("color", "Color")}</Menu.SubmenuRoot
							>
						</Menu.FilterProvider>
						<Menu.RadioGroup data-testid="Align" defaultValue="left">
							<Menu.RadioItem value="left" label="Left" data-testid="Left"
								><text>Left</text></Menu.RadioItem
							>
						</Menu.RadioGroup>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<view data-testid="page" onlayoutchange={keepPage}>
	{#if isPlain}
		{@render menu()}
	{:else}
		<Menu.FilterProvider
			onValueChange={(query, { reason }) => void log.push(`"${query}":${reason}`)}
			{...provider}
		>
			{@render menu()}
		</Menu.FilterProvider>
	{/if}
</view>
