<!-- The scroll containers of the scroll reset cases, by `layout`: `viewport` (a scrollable `<div data-testid="viewport">` around a scrolling List in the popup), `clipped` (the viewport, then an… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		items,
		layout,
	}: {
		items: readonly string[];
		layout: "viewport" | "clipped" | "inline-dialog" | "portal-dialog";
	} = $props();

	let dialog: HTMLDivElement | undefined = $state();
</script>

{#snippet list(style?: string)}
	<Combobox.List {style}>
		<Combobox.Collection>
			{#snippet children(item: string)}
				<Combobox.Item value={item}>{item}</Combobox.Item>
			{/snippet}
		</Combobox.Collection>
	</Combobox.List>
{/snippet}

{#snippet popup()}
	<Combobox.Positioner>
		<Combobox.Popup>
			{#if layout === "viewport"}
				<div data-testid="viewport" style="max-height: 100px; overflow-y: auto">
					{@render list("overflow-y: auto")}
				</div>
			{:else if layout === "clipped"}
				<div data-testid="viewport" style="height: 100px; overflow-y: auto">
					<div style="overflow-y: clip">{@render list()}</div>
				</div>
			{:else}
				{@render list()}
			{/if}
		</Combobox.Popup>
	</Combobox.Positioner>
{/snippet}

{#if layout === "inline-dialog"}
	<Combobox.Root {items} inline open>
		<div
			role="dialog"
			data-testid="dialog"
			style="height: 80px; overflow-y: auto; overflow-anchor: none"
		>
			<div style="height: 100px"></div>
			<Combobox.Input data-testid="input" />
			<div data-testid="viewport" style="height: 100px; overflow-y: auto">{@render list()}</div>
		</div>
	</Combobox.Root>
{:else if layout === "portal-dialog"}
	<Combobox.Root {items} open>
		<div
			bind:this={dialog}
			role="dialog"
			data-testid="dialog"
			style="height: 80px; overflow-y: auto; overflow-anchor: none"
		>
			<div style="height: 100px"></div>
			<Combobox.Input data-testid="input" />
			<Combobox.Portal container={dialog}>{@render popup()}</Combobox.Portal>
		</div>
	</Combobox.Root>
{:else}
	<Combobox.Root {items}>
		<Combobox.Input data-testid="input" />
		<Combobox.Portal>{@render popup()}</Combobox.Portal>
	</Combobox.Root>
{/if}
