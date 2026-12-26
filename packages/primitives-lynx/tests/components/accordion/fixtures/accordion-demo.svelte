<!-- An accordion of the items the test names, and its value. -->
<script lang="ts">
	import {
		Accordion,
		type AccordionItemProps,
		type AccordionRootProps,
	} from "../../../../src/index.js";

	let {
		names = ["one", "two"],
		items = {},
		value = $bindable([]),
		...root
	}: AccordionRootProps<string> & {
		names?: readonly string[];
		/** Props for the items, by name. */
		items?: Record<string, AccordionItemProps>;
	} = $props();
</script>

<Accordion.Root bind:value {...root}>
	{#each names as name (name)}
		<Accordion.Item data-testid={name} value={name} {...items[name]}>
			{#snippet children({ state })}
				<Accordion.Header data-testid={`${name}-header`}>
					<Accordion.Trigger data-testid={`${name}-trigger`}
						><text>{state.index} {name}</text></Accordion.Trigger
					>
				</Accordion.Header>
				<Accordion.Panel data-testid={`${name}-panel`}><text>About {name}</text></Accordion.Panel>
			{/snippet}
		</Accordion.Item>
	{/each}
</Accordion.Root>
<text data-testid="value">{value.join("+") || "none"}</text>
