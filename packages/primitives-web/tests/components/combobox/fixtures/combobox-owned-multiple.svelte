<!-- The `App`s of a multiple combobox whose value is their own state (`useState` with `onValueChange={setValue}`), starting at `initial`, with the selected index probe and a button… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	import IndexProbe from "./combobox-index-probe.svelte";
	import KeyedItems from "./combobox-keyed-items.svelte";

	let {
		items,
		direct = false,
		initial,
		nextValue,
		buttonTestId,
	}: {
		items: string[];
		direct?: boolean;
		initial: string[];
		nextValue: string[];
		buttonTestId: string;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value: string[] = $state(initial);
</script>

<Combobox.Root items={direct ? undefined : items} multiple bind:value>
	<Combobox.Input data-testid="input" />
	<IndexProbe />
	<button type="button" data-testid={buttonTestId} onclick={() => (value = nextValue)}>Set</button>
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					{#if direct}
						{#each items as item (item)}
							<Combobox.Item value={item}>{item}</Combobox.Item>
						{/each}
					{:else}
						<KeyedItems>
							{#snippet children(item: unknown)}
								<Combobox.Item value={item}>{item}</Combobox.Item>
							{/snippet}
						</KeyedItems>
					{/if}
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
