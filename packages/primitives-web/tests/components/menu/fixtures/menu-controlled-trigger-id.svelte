<!--
  A menu with three detached triggers whose app holds `open` and `triggerId`, both fed from the
  change details, and opens it from outside: by its state ("Open externally") or its handle ("Open
  via handle"), both on the second trigger. The item shows the trigger's payload.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	const handle = Menu.createHandle<string>();

	let open = $state(false);
	let triggerId: string | null = $state(null);
</script>

<Menu.Root
	{handle}
	{open}
	{triggerId}
	onOpenChange={(nextOpen, eventDetails) => {
		open = nextOpen;
		triggerId = eventDetails.trigger?.id ?? null;
	}}
>
	{#snippet children({ payload })}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-testid="popup">
					<Menu.Item>{payload}</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	{/snippet}
</Menu.Root>
<Menu.Trigger {handle} payload="Library">Library</Menu.Trigger>
<Menu.Trigger {handle} payload="Playback" id="second-trigger">Playback</Menu.Trigger>
<Menu.Trigger {handle} payload="Sharing">Sharing</Menu.Trigger>
<button
	type="button"
	onclick={() => {
		open = true;
		triggerId = "second-trigger";
	}}
>
	Open externally
</button>
<button type="button" onclick={() => handle.open("second-trigger")}>Open via handle</button>
