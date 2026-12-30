<script lang="ts">
	import { Combobox, keepPage } from "../../../../src/index.js";

	let { isRendered = false }: { isRendered?: boolean } = $props();
</script>

{#snippet size(name: string)}
	{#if isRendered}
		<Combobox.Item value={name} data-testid={name}>
			{#snippet render({ props })}<text {...props}>{name}</text>{/snippet}
		</Combobox.Item>
	{:else}
		<Combobox.Item value={name} data-testid={name}>
			{#snippet children({ state })}
				<text>{name}{state.selected ? ", yours" : ""}</text>
			{/snippet}
		</Combobox.Item>
	{/if}
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Combobox.Root items={["Small", "Large"]}>
		<Combobox.Trigger data-testid="trigger">
			{#snippet children({ state })}
				<text>{state.open ? "open" : "closed"}, {state.placeholder ? "empty" : "chosen"}</text>
			{/snippet}
		</Combobox.Trigger>
		<Combobox.Icon data-testid="icon">+</Combobox.Icon>
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup data-testid="popup">
					<Combobox.List>
						<Combobox.Collection>
							{#snippet children(name: string)}{@render size(name)}{/snippet}
						</Combobox.Collection>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</scroll-view>
