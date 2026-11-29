<!--
  The canonical Accordion: a Root with one Item per entry of `items` (two by default), each a
  Header with a Trigger named by its label and a Panel with text, each part with the props the
  test passes.
-->
<script lang="ts">
	import {
		Accordion,
		type AccordionItemProps,
		type AccordionPanelProps,
		type AccordionRootProps,
		type AccordionTriggerProps,
	} from "#lib/components/accordion/index.js";

	interface DemoItem {
		label: string;
		itemProps?: AccordionItemProps;
		triggerProps?: AccordionTriggerProps;
		panelProps?: AccordionPanelProps;
	}

	let {
		value = $bindable(),
		rootProps = {},
		items = [{ label: "One" }, { label: "Two" }],
	}: {
		value?: unknown[] | undefined;
		rootProps?: AccordionRootProps;
		items?: DemoItem[];
	} = $props();
</script>

<Accordion.Root bind:value {...rootProps}>
	{#each items as item (item.label)}
		<Accordion.Item {...item.itemProps}>
			<Accordion.Header>
				<Accordion.Trigger {...item.triggerProps}>{item.label}</Accordion.Trigger>
			</Accordion.Header>
			<Accordion.Panel data-testid={`panel-${item.label}`} {...item.panelProps}>
				{item.label} content
			</Accordion.Panel>
		</Accordion.Item>
	{/each}
</Accordion.Root>
