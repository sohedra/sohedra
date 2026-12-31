<!-- An editor's tabs, each with a button that closes it. -->
<script lang="ts">
	import { Button, Tabs } from "../../../../src/index.js";

	let { log = [], value = "a" }: { log?: string[]; value?: string } = $props();

	let open = $state(["a", "b", "c"]);

	function close(name: string) {
		log.push(`closed ${name}`);
		open = open.filter((other) => other !== name);
	}
</script>

<Tabs.Root
	defaultValue={value}
	onValueChange={(next, { reason }) => void log.push(`${next}:${reason}`)}
>
	<Tabs.List id="tabs" gap={1}>
		{#each open as name (name)}
			<Tabs.Tab id={name} value={name} flexDirection="row" gap={1}>
				<text>{name}</text>
				<Button
					id={`close ${name}`}
					onPress={(event) => {
						event.stopPropagation();
						close(name);
					}}
				>
					<text>x</text>
				</Button>
			</Tabs.Tab>
		{/each}
	</Tabs.List>
</Tabs.Root>
