<!-- A menu of commands in groups with a search field and two submenus, one of which filters too, and what
     happened. -->
<script lang="ts">
	import {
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
		top = 0,
		found = [],
		...root
	}: {
		log?: string[];
		provider?: MenuFilterProviderProps;
		/** Whether the menu itself has no filter: only one submenu does. */
		isPlain?: boolean;
		/** The rows above the menu's trigger. */
		top?: number;
		/** Commands that a search brings, a moment after something is typed. They have no `label`. */
		found?: string[];
		/** The props of the submenus' triggers. */
		trigger?: MenuSubmenuTriggerProps;
	} & MenuRootProps = $props();

	let arrived: string[] = $state([]);
	function typed(query: string, { reason }: { reason: string }) {
		log.push(`"${query}":${reason}`);
		if (reason === "input-change") setTimeout(() => (arrived = found));
	}

	const COLORS = ["Amber", "Blue", "Coral"];
	const heard = (name: string) => ({
		onOpenChange: (open: boolean, { reason }: { reason: string }) =>
			void log.push(`${name}:${open}:${reason}`),
	});
</script>

{#snippet item(name: string)}
	<Menu.Item label={name} id={name} onPress={() => void log.push(name)}
		><text>{name}</text></Menu.Item
	>
{/snippet}

{#snippet submenu(id: string, name: string)}
	<Menu.SubmenuTrigger label={name} {id} {...trigger}><text>{name}</text></Menu.SubmenuTrigger>
	<Menu.Portal>
		<Menu.Positioner align="start">
			<Menu.Popup id={`${id}-popup`}>
				{#if id === "color"}<Menu.Input id="color-input" width={10} />{/if}
				<Menu.List id={`${id}-list`} width={10}>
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
		<Menu.Trigger id="trigger"><text>Edit</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner id="positioner" align="start">
				<Menu.Popup id="popup">
					{#if !isPlain}
						<Menu.Input id="input" width={12}>
							{#snippet render({ props, state })}
								<box flexDirection="row">
									<text id={state.highlighted ? "field is highlighted" : "field"}>:</text>
									<input {...props} />
								</box>
							{/snippet}
						</Menu.Input>
						<Menu.Clear id="clear"><text>x</text></Menu.Clear>
						<Menu.Empty id="empty"><text>Nothing</text></Menu.Empty>
					{/if}
					<Menu.List id="list" width={12}>
						<Menu.Group id="Text">
							<Menu.GroupLabel><text>Text</text></Menu.GroupLabel>
							{@render item("Copy")}
							{@render item("Crop")}
							{#each ["Curl", ...arrived] as name (name)}
								<Menu.Item id={name}><text>{name}</text></Menu.Item>
							{/each}
							<Menu.CheckboxItem
								label="Wrap"
								id="Wrap"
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
						<Menu.RadioGroup id="Align" defaultValue="left">
							<Menu.RadioItem value="left" label="Left" id="Left"><text>Left</text></Menu.RadioItem>
						</Menu.RadioGroup>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start" paddingTop={top}>
	{#if isPlain}
		{@render menu()}
	{:else}
		<Menu.FilterProvider onValueChange={typed} {...provider}>
			{@render menu()}
		</Menu.FilterProvider>
	{/if}
</box>
