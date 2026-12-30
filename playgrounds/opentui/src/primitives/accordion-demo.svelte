<script lang="ts">
	import { Accordion } from "@sohedra/primitives-opentui/accordion";
	import { Collapsible } from "@sohedra/primitives-opentui/collapsible";

	import { showFocus } from "../show-focus.js";

	const QUESTIONS = [
		{ name: "Shipping", answer: "It leaves our warehouse the next working day." },
		{ name: "Returns", answer: "Send it back within 30 days." },
	];
</script>

<Accordion.Root defaultValue={["Returns"]}>
	{#each QUESTIONS as { name, answer } (name)}
		<Accordion.Item value={name}>
			{#snippet children({ state })}
				<Accordion.Header>
					<Accordion.Trigger {@attach showFocus}
						><text>{state.open ? "▾" : "▸"} {name}</text></Accordion.Trigger
					>
				</Accordion.Header>
				<Accordion.Panel paddingLeft={2}><text>{answer}</text></Accordion.Panel>
			{/snippet}
		</Accordion.Item>
	{/each}
</Accordion.Root>
<Collapsible.Root marginTop={1}>
	<Collapsible.Trigger {@attach showFocus}>
		{#snippet children({ state })}<text>{state.open ? "▾" : "▸"} Details</text>{/snippet}
	</Collapsible.Trigger>
	<Collapsible.Panel paddingLeft={2}><text>Made to be repaired.</text></Collapsible.Panel>
</Collapsible.Root>
