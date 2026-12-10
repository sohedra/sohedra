<!--
	An initially open Collapsible whose Panel render snippet drops the element once closed.
-->
<script lang="ts">
	const PANEL_CONTENT = "This is panel content";
	import { Collapsible } from "#lib/components/collapsible/index.js";

	let {
		rootProps = {},
		panelProps = {},
	}: { rootProps?: Collapsible.Root.Props; panelProps?: Collapsible.Panel.Props } = $props();
</script>

<Collapsible.Root defaultOpen {...rootProps}>
	<Collapsible.Trigger>Trigger</Collapsible.Trigger>
	<Collapsible.Panel {...panelProps}>
		{#snippet render({ props, state, children })}
			{#if state.open}
				<div {...props}>{@render children?.()}</div>
			{/if}
		{/snippet}
		{PANEL_CONTENT}
	</Collapsible.Panel>
</Collapsible.Root>
