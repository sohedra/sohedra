<!--
  The `within Composite` tree: a horizontal toolbar (the public composite) with two buttons, then a
  combobox whose Input renders as the toolbar's input, so it joins the toolbar's roving focus.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";
</script>

{#snippet input({ props }: RenderSnippetProps<unknown>)}
	<Toolbar.Input {...props} />
{/snippet}

<Toolbar.Root orientation="horizontal">
	<Toolbar.Button>Item 1</Toolbar.Button>
	<Toolbar.Button>Item 2</Toolbar.Button>
	<Combobox.Root>
		<Combobox.Input render={input} />
	</Combobox.Root>
</Toolbar.Root>
