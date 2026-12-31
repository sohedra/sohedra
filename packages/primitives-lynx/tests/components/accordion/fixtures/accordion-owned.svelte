<script lang="ts">
	import { Accordion, Button } from "../../../../src/index.js";

	/** The app keeps no more than `most` sections open. */
	let { most = 3 }: { most?: number } = $props();

	const sections = ["profile", "privacy", "billing"];
	let open = $state(["profile"]);
</script>

<Accordion.Root
	multiple
	bind:value={
		() => open,
		(next) => {
			if (next.length <= most) {
				open = next;
			}
		}
	}
>
	{#each sections as section (section)}
		<Accordion.Item value={section}>
			<Accordion.Trigger data-testid="{section}-trigger"><text>{section}</text></Accordion.Trigger>
			<Accordion.Panel data-testid="{section}-panel">
				<text>{section} settings</text>
			</Accordion.Panel>
		</Accordion.Item>
	{/each}
</Accordion.Root>
<Button data-testid="all" ontap={() => void open.push("privacy", "billing")}>
	<text>Open all</text>
</Button>
<text data-testid="count">{open.length} open</text>
