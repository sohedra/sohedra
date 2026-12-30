<!-- A form's part that the app can turn off, with tabs in it. -->
<script lang="ts">
	import { Button, Fieldset, Tabs } from "../../../../src/index.js";

	let { log = [], disabled = false }: { log?: string[]; disabled?: boolean } = $props();
</script>

<Button id="before"><text>Before</text></Button>
<Fieldset.Root {disabled}>
	<Tabs.Root
		id="tabs"
		defaultValue="Home"
		onValueChange={(value, { reason }) => void log.push(`${value}:${reason}`)}
	>
		<Tabs.List>
			{#each ["Home", "Files"] as name (name)}
				<Tabs.Tab id={name} value={name}>
					{#snippet children({ state })}
						<text>{state.disabled ? `(${name})` : `${name} `}</text>
					{/snippet}
				</Tabs.Tab>
			{/each}
		</Tabs.List>
		{#each ["Home", "Files"] as name (name)}
			<Tabs.Panel value={name}><text>{name} panel</text></Tabs.Panel>
		{/each}
	</Tabs.Root>
</Fieldset.Root>
