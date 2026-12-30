<script lang="ts">
	import { Accordion } from "@sohedra/primitives-lynx/accordion";
	import { Collapsible } from "@sohedra/primitives-lynx/collapsible";

	const QUESTIONS = [
		{
			name: "Shipping",
			answer: "It leaves our warehouse the next working day, and takes two more.",
		},
		{ name: "Returns", answer: "Send it back within 30 days." },
		{
			name: "Payment",
			answer: "By card, by invoice, or when it arrives at your door in most places.",
		},
	];
	const trigger = "padding: 12px; border-radius: 8px; background-color: #ff3e00";
</script>

<Accordion.Root defaultValue={["Returns"]}>
	{#each QUESTIONS as { name, answer } (name)}
		<Accordion.Item value={name} style="margin-bottom: 8px">
			<Accordion.Header>
				<Accordion.Trigger style={trigger}
					><text style="color: #ffffff">{name}</text></Accordion.Trigger
				>
			</Accordion.Header>
			<Accordion.Panel class="accordion-panel"
				><text style="padding: 12px">{answer}</text></Accordion.Panel
			>
		</Accordion.Item>
	{/each}
</Accordion.Root>
<Collapsible.Root style="margin-top: 24px">
	<Collapsible.Trigger style={trigger}
		><text style="color: #ffffff">Details</text></Collapsible.Trigger
	>
	<Collapsible.Panel class="collapsible-panel"
		><text style="padding: 12px">Everything in the box is made to be repaired.</text
		></Collapsible.Panel
	>
</Collapsible.Root>

<style>
	:global(.accordion-panel),
	:global(.collapsible-panel) {
		overflow: hidden;
		transition: height 200ms ease-out;
	}
	:global(.accordion-panel) {
		height: var(--accordion-panel-height);
	}
	:global(.collapsible-panel) {
		height: var(--collapsible-panel-height);
	}
	:global(.accordion-panel.ui-starting-style),
	:global(.accordion-panel.ui-ending-style),
	:global(.collapsible-panel.ui-starting-style),
	:global(.collapsible-panel.ui-ending-style) {
		height: 0;
	}
</style>
