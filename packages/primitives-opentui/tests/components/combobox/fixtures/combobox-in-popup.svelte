<script lang="ts">
	import {
		Combobox,
		Dialog,
		Menu,
		Popover,
		type ComboboxRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		around = "popover",
		onMenuKey,
		combobox = {},
		inside = false,
		backdrop = false,
		empty = false,
	}: {
		log?: string[];
		around?: "popover" | "dialog" | "menu";
		/** Told each key that the menu around the combobox hears. */
		onMenuKey?: (key: string) => void;
		combobox?: Partial<ComboboxRootProps<string, boolean>>;
		/** Whether the input is in the combobox's popup, which its trigger opens. */
		inside?: boolean;
		/** Whether the combobox has a Backdrop of its own. */
		backdrop?: boolean;
		empty?: boolean;
	} = $props();

	const told = (name: string) => (next: boolean, details: { reason: string }) =>
		void log.push(`${name}:${next}:${details.reason}`);
</script>

{#snippet field()}<Combobox.Input id="input" width={10} />{/snippet}

{#snippet content()}
	<Combobox.Root
		items={["Gala", "Fuji"]}
		onOpenChange={told("combobox")}
		onValueChange={(value) => void log.push(`${value}`)}
		{...combobox as Partial<ComboboxRootProps<string>>}
	>
		{#if !inside}
			<Combobox.InputGroup id="group" flexDirection="row" width={16}>
				{#if combobox.multiple}
					<Combobox.Chips flexDirection="row">
						<Combobox.Value>
							{#snippet children(names: unknown)}
								{#each names as string[] as name (name)}
									<Combobox.Chip id={`chip ${name}`}><text>{name}</text></Combobox.Chip>
								{/each}
							{/snippet}
						</Combobox.Value>
						{@render field()}
					</Combobox.Chips>
				{:else}
					{@render field()}
				{/if}
			</Combobox.InputGroup>
		{/if}
		<Combobox.Trigger id="trigger">
			<Combobox.Value id="value" placeholder="Apple" />
		</Combobox.Trigger>
		<Combobox.Portal>
			{#if backdrop}<Combobox.Backdrop />{/if}
			<Combobox.Positioner side="right" align="start">
				<Combobox.Popup id="popup" border>
					{#if inside}{@render field()}{/if}
					{#if empty}
						<Combobox.Empty><text>Nothing</text></Combobox.Empty>
					{/if}
					<Combobox.List id="list" width={8}>
						<Combobox.Collection>
							{#snippet children(name: string)}
								<Combobox.Item id={`item ${name}`} value={name}>
									{#snippet children({ state })}
										<text>{name}{state.highlighted ? " ›" : ""}</text>
									{/snippet}
								</Combobox.Item>
							{/snippet}
						</Combobox.Collection>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	{#if around === "popover"}
		<Popover.Root defaultOpen onOpenChange={told("popover")}>
			<Popover.Trigger id="filters"><text>Filters</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner align="start">
					<Popover.Popup id="panel" border>{@render content()}</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{:else if around === "menu"}
		<Menu.Root defaultOpen onOpenChange={told("menu")}>
			<Menu.Trigger id="filters"><text>Filters</text></Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="start">
					<Menu.Popup id="panel" border onKeyDown={(key) => onMenuKey?.(key.name)}>
						{@render content()}
						{#each ["Find", "Go"] as name (name)}
							<Menu.Item id={`menu ${name}`} label={name}>
								{#snippet children({ state })}
									<text>{name}{state.highlighted ? " ›" : ""}</text>
								{/snippet}
							</Menu.Item>
						{/each}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	{:else}
		<Dialog.Root defaultOpen onOpenChange={told("dialog")}>
			<Dialog.Portal>
				<Dialog.Backdrop />
				<Dialog.Popup id="panel" position="absolute" top={2} border>
					{@render content()}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
	<box id="outside" position="absolute" top={14}><text>Outside</text></box>
</box>
