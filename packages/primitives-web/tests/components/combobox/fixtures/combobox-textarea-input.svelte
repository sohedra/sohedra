<!--
  A combobox whose Input renders a `<textarea data-testid="input">` through its `render` snippet
  (the `render={<textarea />}`), over the root's `items` through Combobox.Collection: in
  Portal > Positioner > Popup, or straight in the root with `inline`.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let { items, inline = false }: { items: readonly string[]; inline?: boolean } = $props();
</script>

{#snippet textarea({ props }: RenderSnippetProps<unknown>)}
	<textarea {...props} data-testid="input"></textarea>
{/snippet}

{#snippet list()}
	<Combobox.List>
		<Combobox.Collection>
			{#snippet children(item: string)}<Combobox.Item value={item}>{item}</Combobox.Item>{/snippet}
		</Combobox.Collection>
	</Combobox.List>
{/snippet}

<Combobox.Root {items} {inline}>
	<Combobox.Input render={textarea} />
	{#if inline}
		{@render list()}
	{:else}
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>{@render list()}</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	{/if}
</Combobox.Root>
