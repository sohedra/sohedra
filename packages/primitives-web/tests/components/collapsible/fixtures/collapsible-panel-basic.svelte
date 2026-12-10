<!--
	Collapsible.Root with a Trigger and a Panel. `trigger: null` renders an empty Trigger
	(`<Collapsible.Trigger />`) and `trigger: false` none; `content: null` renders a Panel without
	children.
-->
<script lang="ts">
	const PANEL_CONTENT = "This is panel content";
	import { Collapsible } from "#lib/components/collapsible/index.js";

	let {
		rootProps = {},
		panelProps = {},
		trigger = "Trigger",
		content = PANEL_CONTENT,
	}: {
		rootProps?: Collapsible.Root.Props;
		panelProps?: Collapsible.Panel.Props;
		trigger?: string | null | false;
		content?: string | null;
	} = $props();
</script>

<Collapsible.Root {...rootProps}>
	{#if trigger === null}
		<Collapsible.Trigger />
	{:else if trigger !== false}
		<Collapsible.Trigger>{trigger}</Collapsible.Trigger>
	{/if}
	{#if content === null}
		<Collapsible.Panel {...panelProps} />
	{:else}
		<Collapsible.Panel {...panelProps}>{content}</Collapsible.Panel>
	{/if}
</Collapsible.Root>
