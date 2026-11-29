<!--
	An initially open, kept-mounted Panel whose render snippet holds a child component that calls
	`onClose` from an effect when the panel closes.
-->
<script lang="ts">
	const PANEL_CONTENT = "This is panel content";
	import { Collapsible } from "#lib/components/collapsible/index.js";

	import PanelOnClose from "./collapsible-panel-on-close.svelte";

	let { panelProps = {}, onClose }: { panelProps?: Collapsible.Panel.Props; onClose: () => void } =
		$props();
</script>

<Collapsible.Root defaultOpen>
	<Collapsible.Trigger>Trigger</Collapsible.Trigger>
	<Collapsible.Panel keepMounted {...panelProps}>
		{#snippet render({ props, state, children })}
			<div {...props}>
				<PanelOnClose open={state.open} {onClose} />
				{@render children?.()}
			</div>
		{/snippet}
		{PANEL_CONTENT}
	</Collapsible.Panel>
</Collapsible.Root>
