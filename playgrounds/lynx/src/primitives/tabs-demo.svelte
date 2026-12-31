<script lang="ts">
	import { Tabs } from "@sohedra/primitives-lynx/tabs";

	const tabs = [
		{ value: "overview", label: "Overview", text: "Svelte on Lynx." },
		{ value: "details", label: "Details", text: "A tap opens a tab." },
		{ value: "closed", label: "Closed", text: "Nobody reads this.", disabled: true },
	];
</script>

<Tabs.Root defaultValue="overview">
	<Tabs.List style="display: flex; flex-direction: row; border-bottom: 1px solid #d4d4d4">
		{#each tabs as { value, label, disabled } (value)}
			<Tabs.Tab {value} {disabled} accessibility-label={label} style="padding: 12px">
				{#snippet children({ state })}
					<text
						accessibility-element={false}
						style={`color: ${state.disabled ? "#a3a3a3" : state.active ? "#c2410c" : "#171717"}`}
					>
						{label}
					</text>
				{/snippet}
			</Tabs.Tab>
		{/each}
	</Tabs.List>
	{#each tabs as { value, text } (value)}
		<Tabs.Panel {value} style="padding: 16px 12px"><text>{text}</text></Tabs.Panel>
	{/each}
</Tabs.Root>
