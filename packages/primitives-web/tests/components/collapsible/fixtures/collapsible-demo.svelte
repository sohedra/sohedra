<!--
  The canonical Collapsible: a Root, a Trigger labelled "Toggle" and a Panel with text, each with
  the props the test passes.
-->
<script lang="ts">
	import {
		Collapsible,
		type CollapsiblePanelProps,
		type CollapsibleRootProps,
		type CollapsibleTriggerProps,
	} from "#lib/components/collapsible/index.js";

	let {
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		panelProps = {},
	}: {
		open?: boolean | undefined;
		rootProps?: CollapsibleRootProps;
		triggerProps?: CollapsibleTriggerProps;
		panelProps?: CollapsiblePanelProps;
	} = $props();
</script>

<Collapsible.Root bind:open {...rootProps}>
	<Collapsible.Trigger {...triggerProps}>Toggle</Collapsible.Trigger>
	<Collapsible.Panel data-testid="panel" {...panelProps}>Content</Collapsible.Panel>
</Collapsible.Root>
