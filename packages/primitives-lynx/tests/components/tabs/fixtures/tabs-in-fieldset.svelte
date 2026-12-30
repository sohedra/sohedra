<!-- A form's part that the app can turn off, with tabs in it. -->
<script lang="ts">
	import { Fieldset, keepPage, Tabs } from "../../../../src/index.js";
	import AppTab from "./app-tab.svelte";

	let { log = [], isOff = false }: { log?: string[]; isOff?: boolean } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Fieldset.Root disabled={isOff}>
		<Tabs.Root defaultValue="home" onValueChange={(value) => log.push(value)}>
			<Tabs.List>
				{#each ["home", "mail"] as name (name)}
					<AppTab data-testid={name} label={name} value={name} />
				{/each}
			</Tabs.List>
			{#each ["home", "mail"] as name (name)}
				<Tabs.Panel data-testid="{name} panel" value={name}><text>About {name}</text></Tabs.Panel>
			{/each}
		</Tabs.Root>
	</Fieldset.Root>
</scroll-view>
