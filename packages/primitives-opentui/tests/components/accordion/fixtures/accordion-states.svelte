<script lang="ts">
	import { Accordion, type AccordionRootProps } from "../../../../src/index.js";

	let {
		told,
		root = {},
	}: {
		log?: string[];
		/** By part: each state it was given. */
		told: Record<string, object[]>;
		root?: Partial<AccordionRootProps<string>>;
	} = $props();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<Accordion.Root keepMounted {...root}>
	{#snippet children({ state: all })}
		<text>{tell("Root", all)}</text>
		{#each ["first", "second"] as name (name)}
			<Accordion.Item value={name} disabled={name === "second"}>
				{#snippet children({ state: item })}
					<text>{tell(`${name} Item`, item)}</text>
					<Accordion.Header>
						{#snippet children({ state: header })}
							<text>{tell(`${name} Header`, header)}</text>
							<Accordion.Trigger id={name}>
								{#snippet children({ state })}
									<text>{name}{tell(`${name} Trigger`, state)}</text>
								{/snippet}
							</Accordion.Trigger>
						{/snippet}
					</Accordion.Header>
					<Accordion.Panel>
						{#snippet children({ state })}<text>{tell(`${name} Panel`, state)}</text>{/snippet}
					</Accordion.Panel>
				{/snippet}
			</Accordion.Item>
		{/each}
	{/snippet}
</Accordion.Root>
