<!--
  The list conformance tree for Combobox.Root: the root's `items` through Combobox.Collection, the
  labelled Input as the suite's trigger and the List as its scroller, between Before and After
  buttons.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		root = {},
		items = [],
		disabledItems = [],
		onItemClick,
		listStyle = "",
		itemStyle = "",
	}: {
		root?: Record<string, unknown>;
		items?: readonly string[];
		disabledItems?: readonly string[];
		onItemClick?: (event: MouseEvent) => void;
		listStyle?: string;
		itemStyle?: string;
	} = $props();
</script>

<button type="button">Before</button>
<Combobox.Root {items} {...root}>
	<Combobox.Input data-testid="trigger" aria-label="Search" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup data-testid="popup">
				<Combobox.List data-testid="list" style={listStyle}>
					<Combobox.Collection>
						{#snippet children(item: string)}
							<Combobox.Item
								value={item}
								disabled={disabledItems.includes(item)}
								style={itemStyle}
								onclick={onItemClick}
							>
								<span>{item}</span>
							</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
<button type="button">After</button>
