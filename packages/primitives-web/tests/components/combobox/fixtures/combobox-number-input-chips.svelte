<!--
  A multiple combobox (`defaultValue` ["apple"]) whose Chips hold one written-out Chip
  (`data-testid="chip"`) and an Input rendered as an `<input type="number">` through its `render`
  snippet (the `render={<input type="number" />}`), whose `selectionStart` is `null`.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";
</script>

{#snippet numberInput({ props }: RenderSnippetProps<unknown>)}
	<input {...props} type="number" />
{/snippet}

<Combobox.Root multiple defaultValue={["apple"]}>
	<Combobox.Chips>
		<Combobox.Chip data-testid="chip">apple</Combobox.Chip>
		<Combobox.Input render={numberInput} />
	</Combobox.Chips>
</Combobox.Root>
