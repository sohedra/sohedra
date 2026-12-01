<!--
	Tabs and panels with plain-object values (module constants, never held in `$state`):
	uncontrolled with `defaultValue={TABS[0]}`, or bound to a user `$state` that starts empty
	(`bound`); with `mixed`, an uncontrolled root of `MIXED` tabs and kept-mounted panels.
-->
<script lang="ts" module>
	export const TABS = [{ id: "one" }, { id: "two" }];
	/** The original's "values of different types", a plain object among them. */
	export const MIXED: unknown[] = [0, "1", { value: 2 }, () => 3, Symbol("4"), /5/];
</script>

<script lang="ts">
	import { Tabs } from "#lib/components/tabs/index.js";

	type Tab = (typeof TABS)[number];

	let { bound = false, mixed = false }: { bound?: boolean; mixed?: boolean } = $props();

	let value = $state<Tab>();

	/** The bound value. */
	export function getValue() {
		return value;
	}
</script>

{#snippet parts()}
	<Tabs.List>
		{#each TABS as tab (tab.id)}
			<Tabs.Tab value={tab}>{tab.id}</Tabs.Tab>
		{/each}
	</Tabs.List>
	{#each TABS as tab (tab.id)}
		<Tabs.Panel value={tab} data-testid={`${tab.id}-panel`}>{tab.id} panel</Tabs.Panel>
	{/each}
{/snippet}

{#if mixed}
	<Tabs.Root>
		<Tabs.List>
			{#each MIXED as value, index (index)}
				<Tabs.Tab {value}></Tabs.Tab>
			{/each}
		</Tabs.List>
		{#each MIXED as value, index (index)}
			<Tabs.Panel {value} keepMounted></Tabs.Panel>
		{/each}
	</Tabs.Root>
{:else if bound}
	<Tabs.Root bind:value>{@render parts()}</Tabs.Root>
{:else}
	<Tabs.Root defaultValue={TABS[0]}>{@render parts()}</Tabs.Root>
{/if}
