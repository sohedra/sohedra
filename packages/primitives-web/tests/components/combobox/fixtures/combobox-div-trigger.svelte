<!--
  A combobox (`rootProps`) with only a disabled, non-native Trigger rendered as a
  `<div data-testid="trigger">` through its `render` snippet (the
  `<Combobox.Trigger disabled nativeButton={false} render={<div />} />`).
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let { rootProps = {} }: { rootProps?: Record<string, unknown> } = $props();
</script>

{#snippet div({ props }: RenderSnippetProps<unknown>)}
	<div {...props} data-testid="trigger"></div>
{/snippet}

<Combobox.Root {...rootProps}>
	<Combobox.Trigger disabled nativeButton={false} render={div} />
</Combobox.Root>
