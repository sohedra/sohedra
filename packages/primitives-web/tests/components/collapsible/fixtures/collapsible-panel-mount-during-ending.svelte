<!--
	A Panel whose render snippet renders the element only while open or ending, reporting each
	transition status it renders with.
-->
<script lang="ts">
	const PANEL_CONTENT = "This is panel content";
	import { Collapsible } from "#lib/components/collapsible/index.js";

	let { onStatus }: { onStatus: (status: Collapsible.Panel.State["transitionStatus"]) => void } =
		$props();
</script>

<Collapsible.Root defaultOpen>
	<Collapsible.Trigger>Trigger</Collapsible.Trigger>
	<Collapsible.Panel>
		{#snippet render({ props, state, children })}
			{onStatus(state.transitionStatus)}
			{#if state.open || state.transitionStatus === "ending"}
				<div {...props}>{@render children?.()}</div>
			{/if}
		{/snippet}
		{PANEL_CONTENT}
	</Collapsible.Panel>
</Collapsible.Root>
