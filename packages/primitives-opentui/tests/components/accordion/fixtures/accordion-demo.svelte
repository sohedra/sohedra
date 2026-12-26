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
		<Accordion.Item id={name} value={name} {...items[name]}>
			{#snippet children({ state })}
				<Accordion.Header id={`${name}-header`}>
					<Accordion.Trigger id={`${name}-trigger`}
						><text>{state.index} {name}</text></Accordion.Trigger
					>
				</Accordion.Header>
				<Accordion.Panel id={`${name}-panel`}><text>About {name}</text></Accordion.Panel>
			{/snippet}
		</Accordion.Item>
	{/each}
</Accordion.Root>
<text id="value">{value.join("+") || "none"}</text>
