<!-- Ten tabs in a list that shows about three of them, and scrolls, in a page that does too. -->
<script lang="ts">
	import { Tabs } from "../../../../src/index.js";

	let { value = "Tab 0", hasTabs = true }: { log?: string[]; value?: string; hasTabs?: boolean } =
		$props();
</script>

<scrollbox id="page" width={30} height={4}>
	<box height={6} flexShrink={0}><text>Above</text></box>
	{#if hasTabs}
		<Tabs.Root bind:value>
			<Tabs.List id="list" width={20} height={2}>
				{#snippet render({ props, children })}
					<scrollbox {...props} scrollX scrollY={false} contentOptions={{ flexDirection: "row" }}>
						{@render children?.()}
					</scrollbox>
				{/snippet}
				{#each { length: 10 }, i (i)}
					<Tabs.Tab id={`Tab ${i}`} value={`Tab ${i}`} flexShrink={0} paddingRight={1}>
						<text>Tab {i}</text>
					</Tabs.Tab>
				{/each}
			</Tabs.List>
		</Tabs.Root>
	{/if}
	<box height={6} flexShrink={0}><text>Below</text></box>
</scrollbox>
