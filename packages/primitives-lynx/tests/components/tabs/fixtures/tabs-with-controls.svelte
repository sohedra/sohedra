<script lang="ts">
	import { Button, keepPage, Popover, Tabs } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Tabs.Root defaultValue="home">
		<Tabs.List>
			<input data-testid="search" />
			<Tabs.Tab data-testid="home" value="home"><text>Home</text></Tabs.Tab>
			<Tabs.Tab data-testid="mail" value="mail">
				<text>Mail</text>
				<Button data-testid="close" oncatchtap={({ type }) => log.push(`close ${type}`)}>
					<text>x</text>
				</Button>
			</Tabs.Tab>
		</Tabs.List>
		<Tabs.Panel value="home">
			<Tabs.Root defaultValue={1}>
				<Tabs.List>
					<Tabs.Tab data-testid="inner one" value={1}><text>One</text></Tabs.Tab>
					<Tabs.Tab data-testid="inner two" value={2}><text>Two</text></Tabs.Tab>
				</Tabs.List>
				<Tabs.Panel data-testid="inner panel" value={2}><text>second</text></Tabs.Panel>
			</Tabs.Root>
		</Tabs.Panel>
	</Tabs.Root>
	<Popover.Root>
		<Popover.Trigger data-testid="open"><text>Open</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup>
					<Tabs.Root defaultValue="two">
						<Tabs.List>
							<Tabs.Tab data-testid="one" value="one"><text>One</text></Tabs.Tab>
							<Tabs.Tab data-testid="two" value="two"><text>Two</text></Tabs.Tab>
						</Tabs.List>
					</Tabs.Root>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</scroll-view>
