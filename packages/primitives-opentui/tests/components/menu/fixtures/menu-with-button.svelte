<script lang="ts">
	import { Button, Menu } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Menu.Root onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}>
		<Menu.Trigger id="trigger" flexDirection="row" gap={1}>
			{#snippet children({ state })}
				{#if state.open}<text>▾</text>{:else}<text>▸</text>{/if}
				<text>Filter</text>
				<Button id="reset" onPress={() => void log.push("reset")}><text>[x]</text></Button>
			{/snippet}
		</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner align="start">
				<Menu.Popup id="popup">
					<Menu.Item id="item New" onPress={() => void log.push("New")}><text>New</text></Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</box>
