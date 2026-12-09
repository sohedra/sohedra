<!--
  The link handling trees: an open combobox whose first item renders as an `<a>` through a
  `render` snippet (`render={<a href={href} />}`, without `href` when it is `undefined`), with
  the item's `data-testid`, before a plain item.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let { href, testId }: { href?: string; testId: string } = $props();
</script>

{#snippet anchor({ props, children }: RenderSnippetProps<unknown>)}
	<a {...props} {href}>{@render children?.()}</a>
{/snippet}

<Combobox.Root defaultOpen>
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Item value="one" render={anchor} data-testid={testId}>one</Combobox.Item>
					<Combobox.Item value="two">two</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
