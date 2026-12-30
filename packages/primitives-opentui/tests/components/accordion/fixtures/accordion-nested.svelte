<script lang="ts">
	import { Accordion, Collapsible } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Accordion.Root onValueChange={(value) => void log.push(`outer:${value.join("+")}`)}>
	<Accordion.Item value="a">
		<Accordion.Header>
			<Accordion.Trigger id="outer"><text>Outer</text></Accordion.Trigger>
		</Accordion.Header>
		<Accordion.Panel id="outer panel">
			<Accordion.Root onValueChange={(value) => void log.push(`inner:${value.join("+")}`)}>
				<Accordion.Item value="a">
					<Accordion.Trigger id="inner"><text>Inner</text></Accordion.Trigger>
					<Accordion.Panel id="inner panel">
						<Collapsible.Root onOpenChange={(open) => void log.push(`more:${open}`)}>
							<Collapsible.Trigger id="more"><text>More</text></Collapsible.Trigger>
							<Collapsible.Panel id="details"><text>All of it</text></Collapsible.Panel>
						</Collapsible.Root>
						<Collapsible.Trigger id="close"><text>Close</text></Collapsible.Trigger>
					</Accordion.Panel>
				</Accordion.Item>
			</Accordion.Root>
		</Accordion.Panel>
	</Accordion.Item>
</Accordion.Root>
