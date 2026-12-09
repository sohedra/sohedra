<!--
  The `App` of the controlled query clear case: an open combobox whose `inputValue` is "b"
  and never updated, with its Input, a `ClearActiveIndexButton` and a Rerender button (a state
  update the popup renders, React's `forceRender`) inside the popup.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	import IndexProbe from "./combobox-index-probe.svelte";

	let renders = $state(0);
</script>

<Combobox.Root
	items={["apple", "banana", "blueberry", "cherry"]}
	defaultValue="banana"
	bind:inputValue={() => "b", () => {}}
	defaultOpen
>
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.Input data-testid="input" />
				<IndexProbe withClear />
				<button type="button" data-renders={renders} onclick={() => (renders += 1)}>
					Rerender
				</button>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(item: string)}
							<Combobox.Item value={item}>{item}</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
