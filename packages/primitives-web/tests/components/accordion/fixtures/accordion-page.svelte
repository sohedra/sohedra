<!-- An accordion as a page renders it, for the axe checks: three items, the last one disabled. -->
<script lang="ts">
	import { Accordion } from "#lib/components/accordion/index.js";

	let { value = [], keepMounted = false }: { value?: string[]; keepMounted?: boolean } = $props();
</script>

<Accordion.Root defaultValue={value} multiple>
	{#each ["one", "two", "three"] as item (item)}
		<Accordion.Item value={item} disabled={item === "three"}>
			<Accordion.Header>
				<Accordion.Trigger>Section {item}</Accordion.Trigger>
			</Accordion.Header>
			<Accordion.Panel {keepMounted}>Content of section {item}</Accordion.Panel>
		</Accordion.Item>
	{/each}
</Accordion.Root>
