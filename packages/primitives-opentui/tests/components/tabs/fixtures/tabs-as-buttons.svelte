<!-- Tabs that are the app's own buttons, the last one disabled. -->
<script lang="ts">
	import { Button, Tabs } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Tabs.Root
	defaultValue="Home"
	onValueChange={(value, { reason }) => void log.push(`${value}:${reason}`)}
>
	<Tabs.List gap={1}>
		{#each ["Home", "Files", "Log"] as name (name)}
			<Tabs.Tab value={name} disabled={name === "Log"}>
				{#snippet render({ props })}
					<Button {...props} id={name}>
						{#snippet children({ state })}
							<text>{state.disabled ? `(${name})` : name}</text>
						{/snippet}
					</Button>
				{/snippet}
			</Tabs.Tab>
		{/each}
	</Tabs.List>
</Tabs.Root>
