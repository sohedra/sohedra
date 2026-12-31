<script lang="ts">
	import { Button, Drawer, keepPage } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();

	const handle = Drawer.createHandle<string>();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	{#each ["notes", "plan"] as file (file)}
		<Drawer.Trigger id={file} data-testid={file} {handle} payload={`${file}.md`}>
			<text>{file}</text>
		</Drawer.Trigger>
	{/each}
	<Button data-testid="other" ontap={() => handle.open("plan")}><text>Other</text></Button>
	<Button data-testid="ask" ontap={() => void log.push(handle.isOpen ? "open" : "closed")}>
		<text>Is it open?</text>
	</Button>
	<Drawer.Root {handle}>
		{#snippet children({ payload })}
			<Drawer.Portal>
				<Drawer.Viewport>
					<Drawer.Popup data-testid="popup"><text data-testid="file">{payload}</text></Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		{/snippet}
	</Drawer.Root>
</scroll-view>
