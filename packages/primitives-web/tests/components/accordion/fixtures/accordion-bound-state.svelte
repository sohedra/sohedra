<!--
	A multiple Accordion.Root bound to a user's `$state` array (unset at first unless `initial` is
	given), with items "a", "b" and "c"; a button pushes "b" onto the bound array in place.
-->
<script lang="ts">
	import { Accordion } from "#lib/components/accordion/index.js";

	let { initial }: { initial?: string[] } = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);

	export function getValue() {
		return value;
	}
</script>

<Accordion.Root multiple bind:value>
	{#each ["a", "b", "c"] as item (item)}
		<Accordion.Item value={item}>
			<Accordion.Header><Accordion.Trigger>Trigger {item}</Accordion.Trigger></Accordion.Header>
			<Accordion.Panel>Panel {item}</Accordion.Panel>
		</Accordion.Item>
	{/each}
</Accordion.Root>
<button type="button" onclick={() => value!.push("b")}>push b</button>
