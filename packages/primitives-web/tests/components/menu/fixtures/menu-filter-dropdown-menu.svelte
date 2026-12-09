<!-- The FilterDropdown harness (`TestFilterDropdownRoot`, `ControlledFilterDropdownRoot`) as a filterable menu: Menu.FilterProvider (the query bound to `value`, reported to `onValueChange`)… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuFilterProviderChangeEventDetails,
		MenuRootChangeEventDetails,
	} from "#lib/components/menu/menu-types.js";

	let {
		value = $bindable(""),
		onValueChange,
		withTrigger = false,
		triggerLabel = "Choose a country",
		inputLabel = "Filter countries",
		popupId,
		listId,
		items = [],
		clear = "none",
		withEmpty = false,
		withOutside = false,
	}: {
		value?: string;
		onValueChange?: (value: string, details: MenuFilterProviderChangeEventDetails) => void;
		withTrigger?: boolean;
		triggerLabel?: string;
		inputLabel?: string;
		popupId?: string;
		listId?: string;
		items?: string[];
		clear?: "none" | "native" | "disabled" | "disabled-div";
		withEmpty?: boolean;
		withOutside?: boolean;
	} = $props();

	function onOpenChange(_open: boolean, details: MenuRootChangeEventDetails) {
		details.cancel();
	}
</script>

<Menu.FilterProvider bind:value {onValueChange}>
	<Menu.Root open triggerId={withTrigger ? "host-trigger" : undefined} {onOpenChange}>
		{#if withTrigger}<Menu.Trigger id="host-trigger">{triggerLabel}</Menu.Trigger>{/if}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup id={popupId} data-testid="popup">
					<Menu.Input aria-label={inputLabel} />
					{#if clear === "native"}
						<Menu.Clear aria-label="Clear filter" />
					{:else if clear === "disabled"}
						<Menu.Clear aria-label="Clear filter" disabled />
					{:else if clear === "disabled-div"}
						<Menu.Clear aria-label="Clear filter" disabled nativeButton={false}>
							{#snippet render({ props })}<div {...props}></div>{/snippet}
						</Menu.Clear>
					{/if}
					{#if withEmpty}<Menu.Empty>No matches for {value}</Menu.Empty>{/if}
					<Menu.List id={listId} data-testid="list">
						{#each items as item (item)}
							<Menu.Item>{item}</Menu.Item>
						{/each}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
{#if withOutside}<button type="button">Outside</button>{/if}
