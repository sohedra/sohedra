<script lang="ts">
	import { Accordion } from "../../../../src/index.js";
	import AccordionButton from "./accordion-button.svelte";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Accordion.Root>
	<Accordion.Item onOpenChange={(open) => void log.push(open ? "opened" : "closed")}>
		<Accordion.Header>
			<Accordion.Trigger id="faq" onPress={() => void log.push("pressed")}>
				{#snippet render({ props, state, children })}
					<AccordionButton {...props} borderColor={state.open ? "green" : "gray"}>
						{@render children?.()}
					</AccordionButton>
				{/snippet}
				<text>How long does it take?</text>
			</Accordion.Trigger>
		</Accordion.Header>
		<Accordion.Panel id="answer"><text>Two days</text></Accordion.Panel>
	</Accordion.Item>
</Accordion.Root>
