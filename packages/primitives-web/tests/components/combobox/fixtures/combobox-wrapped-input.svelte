<!--
  A combobox whose Input and Trigger sit in a wrapper outside the popup: Combobox.InputGroup
  (`wrapper: "group"`) or a plain padded `<div>` with a `pad` span (`wrapper: "div"`). The items
  are rendered directly.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let { wrapper }: { wrapper: "group" | "div" } = $props();
</script>

{#snippet controls()}
	<Combobox.Input data-testid="input" />
	<Combobox.Trigger>Open</Combobox.Trigger>
{/snippet}

<Combobox.Root items={["apple", "banana"]}>
	{#if wrapper === "group"}
		<Combobox.InputGroup data-testid="group">{@render controls()}</Combobox.InputGroup>
	{:else}
		<div style="padding: 10px">
			<span data-testid="pad">padding</span>
			{@render controls()}
		</div>
	{/if}
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Item value="apple">apple</Combobox.Item>
					<Combobox.Item value="banana">banana</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
