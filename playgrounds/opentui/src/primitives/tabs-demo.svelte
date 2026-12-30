<script lang="ts">
	import { Tabs } from "@sohedra/primitives-opentui/tabs";

	const tabs = [
		{ value: "overview", label: "Overview", text: "Svelte in the terminal, on OpenTUI." },
		{ value: "keys", label: "Keys", text: "Arrows move between tabs; Enter or Space opens one." },
		{ value: "mouse", label: "Mouse", text: "A click opens a tab." },
	];
</script>

<Tabs.Root defaultValue="overview" flexDirection="column">
	<Tabs.List gap={1}>
		{#each tabs as tab (tab.value)}
			<Tabs.Tab value={tab.value} border={true} focusedBorderColor="#FFFF00">
				{#snippet children({ state })}
					<text>{state.active ? `[${tab.label}]` : ` ${tab.label} `}</text>
				{/snippet}
			</Tabs.Tab>
		{/each}
	</Tabs.List>
	{#each tabs as tab (tab.value)}
		<Tabs.Panel value={tab.value} padding={1}><text>{tab.text}</text></Tabs.Panel>
	{/each}
</Tabs.Root>
