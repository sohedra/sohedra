<!-- An active tab and a Tabs.Indicator rendered before hydration, under a CSPProvider with `nonce`. -->
<script lang="ts">
	import { CSPProvider } from "#lib/components/csp-provider/index.js";
	import { Tabs } from "#lib/components/tabs/index.js";

	let { nonce }: { nonce?: string } = $props();
</script>

<CSPProvider {nonce}>
	<Tabs.Root value={1}>
		<Tabs.List>
			<Tabs.Tab value={1}>One</Tabs.Tab>
			<Tabs.Indicator renderBeforeHydration />
		</Tabs.List>
	</Tabs.Root>
</CSPProvider>
