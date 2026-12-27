<!-- Two triggers away from the menu they open by a handle, each with its own file. -->
<script lang="ts">
	import { Menu } from "../../../../src/index.js";

	const handle = Menu.createHandle<string>();
</script>

<Menu.Trigger data-testid="one" {handle} payload="notes.txt"><text>One</text></Menu.Trigger>
<Menu.Trigger data-testid="two" {handle} payload="plan.md"><text>Two</text></Menu.Trigger>
<Menu.Root {handle}>
	{#snippet children({ payload })}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup><Menu.Item><text data-testid="file">{payload}</text></Menu.Item></Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	{/snippet}
</Menu.Root>
