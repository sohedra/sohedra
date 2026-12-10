<!-- The ItemIndicator trees: a combobox with an Input and two items, `items[0]` holding a Combobox.ItemIndicator (`keepMounted`, its `data-testid` `indicatorId`), `items[1]` none. -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		rootProps = {},
		items = ["a", "b"],
		keepMounted,
		indicatorId = "indicator",
		portalKeepMounted = false,
	}: {
		rootProps?: Record<string, unknown>;
		items?: [string, string];
		keepMounted?: boolean;
		indicatorId?: string;
		portalKeepMounted?: boolean;
	} = $props();
</script>

<Combobox.Root
	{...rootProps}
	bind:open={() => rootProps.open as boolean | undefined, () => {}}
	bind:value={() => rootProps.value, () => {}}
>
	<Combobox.Input />
	<Combobox.Portal keepMounted={portalKeepMounted}>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Item value={items[0]}
						>{items[0]}<Combobox.ItemIndicator
							{keepMounted}
							data-testid={indicatorId}
						/></Combobox.Item
					>
					<Combobox.Item value={items[1]}>{items[1]}</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
