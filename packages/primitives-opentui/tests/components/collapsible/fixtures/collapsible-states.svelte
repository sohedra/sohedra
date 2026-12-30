<script lang="ts">
	import { Collapsible, type CollapsibleRootProps } from "../../../../src/index.js";

	let {
		told,
		root = {},
		triggerDisabled,
	}: {
		log?: string[];
		/** By part: each state it was given. */
		told: Record<string, object[]>;
		root?: Partial<CollapsibleRootProps>;
		triggerDisabled?: boolean;
	} = $props();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<Collapsible.Root {...root}>
	{#snippet children({ state: all })}
		<text>{tell("Root", all)}</text>
		<Collapsible.Trigger id="trigger" disabled={triggerDisabled}>
			{#snippet children({ state })}<text>Details{tell("Trigger", state)}</text>{/snippet}
		</Collapsible.Trigger>
		<Collapsible.Panel id="panel" keepMounted>
			{#snippet children({ state })}<text>{tell("Panel", state)}</text>{/snippet}
		</Collapsible.Panel>
	{/snippet}
</Collapsible.Root>
